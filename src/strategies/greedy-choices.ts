import { arrayField } from "@/algorithms/shared/array-trace";
import {
  bar,
  byEnd,
  intervalField,
  intervalIssue,
  parseIntervals,
  span,
  timeline,
  type Interval,
} from "@/algorithms/shared/intervals";
import { knapsack } from "@/algorithms/dynamic-programming/knapsack";
import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { Tone } from "@/types/view";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export interface CoinDecision {
  readonly step: number;
  readonly coin: number;
  /** Amount still to be paid before this coin. */
  readonly before: number;
}

export const greedyCoins = defineAlgorithm({
  pseudocode: [
    "GREEDY-COINS(coins, amount)",
    "  sort the coins from largest to smallest",
    "  for each coin c in that order",
    "    while c ≤ amount",
    "      pay c; amount ← amount − c",
    "  if amount = 0: return the coins paid",
    "  return failed",
  ],
  legend: [
    ["current", "Largest coin that fits"],
    ["off", "Too large or used up"],
    ["done", "Paid"],
  ],
  fields: {
    coins: arrayField([1, 3, 4], { label: "Coins", min: 1, minLength: 1, maxLength: 6 }),
    amount: { type: "int", label: "Amount", default: 6, min: 0, max: 40 },
  },
  run({ coins, amount }, recorder) {
    const kinds = [...new Set(coins)].sort((a, b) => b - a);
    const paid: number[] = [];
    const decisions: CoinDecision[] = [];
    let left = amount;
    let steps = 0;
    const step = (details: Omit<StepInput, "views">, tones: readonly Tone[]) => {
      steps++;
      recorder.step(() => ({
        ...details,
        vars: { "amount left": left },
        counters: { "coins paid": paid.length },
        views: [
          {
            kind: "array",
            title: "Coins, largest first",
            slot: "stage",
            cells: kinds.map((value, i) => ({ value, tone: tones[i] ?? "idle" })),
          },
          {
            kind: "array",
            title: "Paid so far",
            slot: "stage",
            cells: paid.map((value) => ({ value, tone: "done" })),
          },
        ],
      }));
    };
    step(
      { op: "Sort", lines: [1, 2], text: "The largest coins come first." },
      kinds.map(() => "idle"),
    );
    kinds.forEach((coin, at) => {
      const tones = (here: Tone) =>
        kinds.map((_, i) => (i < at ? "off" : i === at ? here : "idle"));
      while (coin <= left) {
        const before = left;
        decisions.push({ step: steps, coin, before });
        paid.push(coin);
        left -= coin;
        step(
          {
            op: "Take coin",
            lines: [3, 4, 5],
            text: `${coin} is the largest coin that fits into ${before}, so it is paid. ${left} remains.`,
            formula: `${before} − ${coin} = ${left}`,
          },
          tones("current"),
        );
      }
      if (left > 0)
        step(
          {
            op: "Next coin",
            lines: [3, 4],
            text: `${coin} does not fit into the remaining ${left}.`,
          },
          tones("off"),
        );
    });
    const isPaid = left === 0;
    step(
      {
        op: "Finished",
        lines: isPaid ? [6] : [7],
        text: isPaid
          ? "The whole amount is paid. Greedy never reconsiders an earlier coin."
          : `No coin fits into the remaining ${left}, and greedy never takes a coin back.`,
        result: isPaid
          ? `${plural(paid.length, "coin")}${paid.length > 0 ? `: ${paid.join(" + ")}` : ""}`
          : `Stuck with ${left} left to pay`,
      },
      kinds.map(() => "idle"),
    );
    return { coins: isPaid ? paid : null, decisions };
  },
});

export const KNAPSACK_RULES = {
  value: {
    name: "Highest value first",
    line: "  sort the items by value, largest first",
    because: "has the highest value of those left",
  },
  weight: {
    name: "Lowest weight first",
    line: "  sort the items by weight, smallest first",
    because: "is the lightest of those left",
  },
  ratio: {
    name: "Highest value per weight first",
    line: "  sort the items by value / weight, largest first",
    because: "has the best value per weight of those left",
  },
} as const;
export type KnapsackRule = keyof typeof KNAPSACK_RULES;

export const greedyKnapsack = (rule: KnapsackRule) =>
  defineAlgorithm({
    pseudocode: [
      "GREEDY-KNAPSACK(items, W)",
      KNAPSACK_RULES[rule].line,
      "  for each item i in that order",
      "    if weight[i] ≤ W",
      "      take i; W ← W − weight[i]",
      "  return the items taken",
    ],
    legend: [
      ["current", "Being considered"],
      ["done", "Taken"],
      ["off", "Does not fit"],
    ],
    fields: knapsack.fields,
    run({ items, capacity }, recorder) {
      const score = ({ weight, value }: { weight: number; value: number }) =>
        rule === "value" ? value : rule === "weight" ? -weight : value / weight;
      const order = items
        .map((item, index) => ({ index, weight: item.weight ?? 1, value: item.value ?? 0 }))
        .sort((a, b) => score(b) - score(a) || a.index - b.index);
      const tones = new Map<number, Tone>();
      const decisions: { step: number; item: number }[] = [];
      let left = capacity;
      let total = 0;
      let steps = 0;
      const step = (details: Omit<StepInput, "views">) => {
        steps++;
        recorder.step(() => ({
          ...details,
          vars: { "capacity left": left, "total value": total },
          views: [
            {
              kind: "table",
              title: "Items in greedy order",
              slot: "stage",
              corner: "Item",
              columns: order.map((i) => String(i.index + 1)),
              rows: [
                ["Weight", (i: (typeof order)[number]) => String(i.weight)] as const,
                ["Value", (i: (typeof order)[number]) => String(i.value)] as const,
                [
                  "Value / weight",
                  (i: (typeof order)[number]) => (i.value / i.weight).toFixed(2),
                ] as const,
              ].map(([label, get]) => ({
                label,
                cells: order.map((i) => ({
                  value: get(i),
                  ...(tones.has(i.index) && { tone: tones.get(i.index) }),
                })),
              })),
            },
            {
              kind: "timeline",
              title: "Knapsack, filled by weight",
              slot: "stage",
              end: Math.max(1, capacity),
              rows: [
                {
                  label: "Weight",
                  bars: order
                    .filter((i) => tones.get(i.index) === "done")
                    .reduce<
                      { id: string; label: string; start: number; end: number; tone: Tone }[]
                    >((bars, i) => {
                      const start = bars.at(-1)?.end ?? 0;
                      const label = `${i.index + 1}`;
                      bars.push({ id: label, label, start, end: start + i.weight, tone: "done" });
                      return bars;
                    }, []),
                },
              ],
            },
          ],
        }));
      };
      step({
        op: "Sort",
        lines: [1, 2],
        text: `The rule is: ${KNAPSACK_RULES[rule].name.toLowerCase()}. Ties keep the order of the input.`,
      });
      for (const item of order) {
        const fits = item.weight <= left;
        tones.set(item.index, fits ? "done" : "off");
        if (fits) {
          decisions.push({ step: steps, item: item.index });
          left -= item.weight;
          total += item.value;
        }
        step({
          op: fits ? "Take item" : "Skip item",
          lines: fits ? [3, 4, 5] : [3, 4],
          text: fits
            ? `Item ${item.index + 1} ${KNAPSACK_RULES[rule].because} and fits, so it is taken. Capacity ${left} remains.`
            : `Item ${item.index + 1} weighs ${item.weight}, but only ${left} is left.`,
        });
      }
      const chosen = decisions.map((d) => d.item).sort((a, b) => a - b);
      step({
        op: "Finished",
        lines: [6],
        text: `Every item was considered once. ${left} of the capacity stays empty.`,
        result: `Total value ${total}${chosen.length > 0 ? ` with items ${chosen.map((i) => i + 1).join(", ")}` : ""}`,
      });
      return { total, chosen, decisions };
    },
  });

export const INTERVAL_RULES = {
  start: { name: "Earliest start first", line: "starts first", because: "starts first" },
  duration: { name: "Shortest first", line: "is shortest", because: "is the shortest" },
  conflicts: {
    name: "Fewest conflicts first",
    line: "overlaps the fewest others",
    because: "overlaps the fewest remaining intervals",
  },
  end: { name: "Earliest finish first", line: "finishes first", because: "finishes first" },
} as const;
export type IntervalRule = keyof typeof INTERVAL_RULES;

export const overlap = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/** Repeatedly selects the best remaining interval by a rule and drops what overlaps it. */
export const greedyIntervals = (rule: IntervalRule, weighted = false) =>
  defineAlgorithm({
    pseudocode: [
      "GREEDY-INTERVALS(I)",
      "  while intervals remain",
      `    select the one that ${INTERVAL_RULES[rule].line}`,
      "      (ties: earliest finish, then earliest start)",
      "    remove everything that overlaps it",
      "  return the selected intervals",
    ],
    legend: [
      ["idle", "Waiting"],
      ["current", "Just selected"],
      ["done", "Selected"],
      ["off", "Overlaps a selected one"],
    ],
    fields: {
      intervals: intervalField(
        weighted
          ? [
              { start: 0, end: 3, weight: 2 },
              { start: 2, end: 8, weight: 9 },
              { start: 8, end: 10, weight: 3 },
            ]
          : [
              { start: 0, end: 10 },
              { start: 1, end: 3 },
              { start: 4, end: 7 },
            ],
        weighted,
      ),
    },
    check: intervalIssue,
    run({ intervals }, recorder) {
      const all = parseIntervals(intervals);
      const shown = [...all].sort(byEnd);
      const tones = new Map<number, Tone>();
      const decisions: { step: number; item: number }[] = [];
      let remaining = all;
      let steps = 0;
      const total = () => decisions.reduce((sum, d) => sum + (all[d.item]?.weight ?? 0), 0);
      const step = (details: Omit<StepInput, "views">) => {
        steps++;
        recorder.step(() => ({
          ...details,
          counters: {
            selected: decisions.length,
            ...(weighted && { "total weight": total() }),
          },
          views: [
            timeline(
              "Intervals by finishing time",
              shown.map((i) => ({
                label: i.label,
                bars: [
                  bar(
                    i,
                    tones.get(i.index) ?? "idle",
                    weighted ? `weight ${i.weight}` : `${i.start}–${i.end}`,
                  ),
                ],
              })),
            ),
          ],
        }));
      };
      step({
        op: "Start",
        lines: [1],
        text: `The rule is: ${INTERVAL_RULES[rule].name.toLowerCase()}.${weighted ? " Weights are not looked at." : ""}`,
      });
      while (remaining.length > 0) {
        const conflicts = (i: Interval) => remaining.filter((o) => o !== i && overlap(i, o)).length;
        const score = (i: Interval) =>
          rule === "start"
            ? i.start
            : rule === "duration"
              ? i.end - i.start
              : rule === "end"
                ? i.end
                : conflicts(i);
        const best = [...remaining].sort((a, b) => score(a) - score(b) || byEnd(a, b))[0];
        if (!best) break;
        const dropped = remaining.filter((i) => i !== best && overlap(i, best));
        for (const d of decisions) tones.set(d.item, "done");
        decisions.push({ step: steps, item: best.index });
        tones.set(best.index, "current");
        for (const i of dropped) tones.set(i.index, "off");
        remaining = remaining.filter((i) => i !== best && !overlap(i, best));
        step({
          op: "Select",
          lines: [2, 3, 4, 5],
          text: `${span(best)} ${INTERVAL_RULES[rule].because}${rule === "conflicts" ? ` (${dropped.length})` : ""}, so it is selected. ${
            dropped.length > 0
              ? `${dropped.map((i) => i.label).join(", ")} ${dropped.length === 1 ? "overlaps it and is" : "overlap it and are"} removed.`
              : "Nothing else overlaps it."
          }`,
        });
      }
      for (const d of decisions) tones.set(d.item, "done");
      const names = decisions.map((d) => all[d.item]?.label);
      step({
        op: "Finished",
        lines: [6],
        text: "No interval is left.",
        result: `${plural(decisions.length, "interval")}${weighted ? `, total weight ${total()}` : ""}${names.length > 0 ? `: ${names.join(", ")}` : ""}`,
      });
      return { chosen: decisions.map((d) => d.item), total: total(), decisions };
    },
  });
