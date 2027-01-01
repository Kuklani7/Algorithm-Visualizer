import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { Tone } from "@/types/view";

const show = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export const fractionalKnapsack = defineAlgorithm({
  pseudocode: [
    "FRACTIONAL-KNAPSACK(items, W)",
    "  sort the items by value / weight, best first",
    "  for each item i in that order",
    "    if weight[i] ≤ W: take all of it",
    "    else take the fraction W / weight[i]",
    "    reduce W by the weight taken",
    "    if W = 0: stop",
  ],
  legend: [
    ["current", "Being added"],
    ["done", "Taken whole"],
    ["path", "Taken partly"],
    ["off", "Left behind"],
  ],
  facts: [
    [
      "Not for 0/1",
      "With whole items only, the best ratio can waste capacity. For capacity 50 and items (10, 60), (20, 100), (30, 120), whole items in ratio order give 160, but the best choice gives 220.",
    ],
  ],
  fields: {
    items: {
      type: "rows",
      label: "Items",
      rowName: "Item",
      maxLength: 10,
      columns: [
        { key: "weight", label: "Weight", min: 1, max: 99 },
        { key: "value", label: "Value", min: 0, max: 999 },
      ],
      default: [
        { weight: 10, value: 60 },
        { weight: 20, value: 100 },
        { weight: 30, value: 120 },
        { weight: 15, value: 30 },
      ],
    },
    capacity: { type: "int", label: "Capacity", default: 50, min: 0, max: 200 },
  },
  run({ items, capacity }, recorder) {
    const sorted = items
      .map((item, index) => ({
        index,
        name: String(index + 1),
        weight: item.weight ?? 1,
        value: item.value ?? 0,
      }))
      .sort((a, b) => b.value * a.weight - a.value * b.weight || a.index - b.index);
    const fractions = new Map<number, number>();
    let left = capacity;
    let total = 0;
    const step = (details: Omit<StepInput, "views">, current?: number) =>
      recorder.step(() => {
        const tone = (index: number): Tone => {
          const fraction = fractions.get(index);
          return index === current
            ? "current"
            : fraction === undefined
              ? "idle"
              : fraction === 1
                ? "done"
                : fraction === 0
                  ? "off"
                  : "path";
        };
        let at = 0;
        return {
          ...details,
          vars: { "capacity left": show(left), "total value": show(total), ...details.vars },
          views: [
            {
              kind: "timeline",
              title: "Knapsack, filled by weight",
              slot: "stage",
              end: Math.max(1, capacity),
              rows: [
                {
                  label: "Contents",
                  bars: sorted
                    .filter((i) => (fractions.get(i.index) ?? 0) > 0)
                    .map((i) => {
                      const start = at;
                      at += i.weight * (fractions.get(i.index) ?? 0);
                      return {
                        id: i.name,
                        label: `Item ${i.name}`,
                        start,
                        end: at,
                        tone: tone(i.index),
                      };
                    }),
                },
              ],
              marks: [{ at: capacity, label: "capacity" }],
            },
            {
              kind: "table",
              title: "Items by ratio",
              slot: "stage",
              corner: "Item",
              columns: ["Weight", "Value", "Value / weight", "Fraction taken"],
              rows: sorted.map((i) => ({
                label: i.name,
                cells: [i.weight, i.value, i.value / i.weight, fractions.get(i.index)].map((v) => ({
                  value: v === undefined ? null : show(v),
                  tone: tone(i.index),
                })),
              })),
            },
          ],
        };
      });
    step({
      op: "Sort",
      lines: [1, 2],
      text: "Every unit of capacity should earn as much as possible, so items are ordered by value per unit of weight.",
    });
    for (const item of sorted) {
      if (left === 0) {
        fractions.set(item.index, 0);
        continue;
      }
      const fraction = Math.min(1, left / item.weight);
      const gained = item.value * fraction;
      fractions.set(item.index, fraction);
      total += gained;
      left = fraction < 1 ? 0 : left - item.weight;
      step(
        {
          op: fraction === 1 ? "Take whole item" : "Take a fraction",
          lines: fraction === 1 ? [3, 4, 6] : [3, 5, 6, 7],
          text:
            fraction === 1
              ? `Item ${item.name} fits completely and adds ${item.value}.`
              : `Only part of item ${item.name} fits. Taking ${show(fraction * 100)}% of it fills the knapsack.`,
          formula:
            fraction === 1
              ? `${show(total - gained)} + ${item.value} = ${show(total)}`
              : `${show(total - gained)} + ${item.value} × ${show(fraction)} = ${show(total)}`,
        },
        item.index,
      );
    }
    step({
      op: "Finished",
      lines: [7],
      text:
        left === 0
          ? "The capacity is used up by the most valuable weight available."
          : "Everything fits.",
      result: `Total value ${show(total)}`,
    });
    return { total, fractions: items.map((_, i) => fractions.get(i) ?? 0) };
  },
});
