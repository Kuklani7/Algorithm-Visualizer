import { arrayField } from "@/algorithms/shared/array-trace";
import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import { defineAlgorithm } from "@/engine/execute";
import type { Recorder } from "@/engine/recorder";

interface Choice {
  /** How much capacity or length it uses. Always positive. */
  readonly size: number;
  readonly value: number;
  readonly name: string;
}

/**
 * Unbounded knapsack and rod cutting are the same recurrence over one row:
 * DP[w] = max(DP[w − size] + value) over all choices, each of which can be used repeatedly.
 */
function fillRow(
  total: number,
  choices: readonly Choice[],
  recorder: Recorder,
  texts: {
    readonly title: string;
    readonly columns: string;
    readonly base: string;
    readonly lines: { base: number[]; choose: number[]; store: number[]; rebuild: number[] };
    /** What the value of an untouched cell is: unused capacity is allowed in a knapsack. */
    readonly start: (w: number, previous: number) => number;
    readonly index: string;
    readonly result: (best: number, used: readonly Choice[]) => string;
    readonly done: string;
  },
) {
  const table = new DpTable({
    title: texts.title,
    corner: texts.columns,
    columns: Array.from({ length: total + 1 }, (_, w) => w),
    rows: ["DP", "Last choice"],
  });
  const dp = [0];
  const last: (Choice | null)[] = [null];
  table.set(0, 0, 0, texts.base);
  table.set(1, 0, "–", "Nothing is chosen.");
  recorder.step(() => ({
    op: "Base case",
    lines: texts.lines.base,
    text: texts.base,
    views: [table.view([[0, 0, "current"]])],
  }));
  for (let w = 1; w <= total; w++) {
    let best = texts.start(w, dp[w - 1] ?? 0);
    let choice: Choice | null = null;
    for (const option of choices) {
      if (option.size > w) continue;
      const rest = dp[w - option.size] ?? 0;
      const candidate = option.value + rest;
      const isBetter = candidate > best || (choice === null && candidate === best && best > 0);
      const before = best;
      if (isBetter) {
        best = candidate;
        choice = option;
      }
      recorder.step(() => ({
        op: isBetter ? "Better" : "Not better",
        lines: texts.lines.choose,
        text: `${option.name} leaves ${w - option.size}, whose best value is ${rest}. Together that is ${candidate}, ${isBetter ? "the best so far" : `not more than ${before}`}.`,
        formula: `${option.value} + DP[${w - option.size}] = ${option.value} + ${rest} = ${candidate}`,
        vars: { [texts.index]: w, best: isBetter ? candidate : before },
        views: [
          table.view([
            [0, w - option.size, "compare"],
            [0, w, "current"],
          ]),
        ],
      }));
    }
    dp[w] = best;
    last[w] = choice;
    const used: Choice | null = choice;
    table.set(
      0,
      w,
      best,
      used ? `${used.value} + DP[${w - used.size}] = ${best}` : `No choice improves it: ${best}`,
    );
    table.set(
      1,
      w,
      used?.name.replace(/^\D*/, "") ?? "–",
      used ? used.name : "Nothing is chosen last.",
    );
    recorder.step(() => ({
      op: "Store",
      lines: texts.lines.store,
      text: used
        ? `The best value for ${w} is ${best}, with ${used.name.toLowerCase()} as the last choice.`
        : `The best value for ${w} is ${best}. No new choice is needed.`,
      vars: { [texts.index]: w, best },
      views: [
        table.view([
          [0, w, "current"],
          [1, w, "current"],
        ]),
      ],
    }));
  }
  const used: Choice[] = [];
  const path: (readonly [number, number, "path"])[] = [];
  for (let w = total; w > 0;) {
    const choice = last[w];
    path.push([1, w, "path"]);
    if (choice) used.push(choice);
    const from = w;
    w -= choice?.size ?? 1;
    const left = w;
    recorder.step(() => ({
      op: choice ? "Take choice" : "Leave empty",
      lines: texts.lines.rebuild,
      text: choice
        ? `The last choice for ${from} was ${choice.name.toLowerCase()}. ${left} remains.`
        : `Nothing was chosen for ${from}, so look at ${left}.`,
      vars: { [texts.index]: from },
      views: [table.view([...path, [1, from, "current"]])],
    }));
  }
  const best = dp[total] ?? 0;
  recorder.step(() => ({
    op: "Finished",
    lines: texts.lines.rebuild,
    text: texts.done,
    result: texts.result(best, used),
    views: [table.view([...path, [0, total, "path"]])],
  }));
  return { best, used };
}

const count = (used: readonly Choice[]) => {
  const totals = new Map<string, number>();
  for (const { name } of used) totals.set(name, (totals.get(name) ?? 0) + 1);
  return [...totals].map(([name, n]) =>
    n > 1 ? `${n} × ${name.toLowerCase()}` : name.toLowerCase(),
  );
};

export const unboundedKnapsack = defineAlgorithm({
  pseudocode: [
    "UNBOUNDED-KNAPSACK(weight, value, W)",
    "  DP[0] ← 0",
    "  for w ← 1 to W",
    "    DP[w] ← DP[w − 1]; last[w] ← none",
    "    for each item i with weight[i] ≤ w",
    "      if value[i] + DP[w − weight[i]] improves DP[w]",
    "        DP[w] ← that value; last[w] ← i",
    "  follow last from W down to 0 to list the items",
  ],
  legend: DP_LEGEND,
  facts: [
    [
      "State",
      "DP[w] is the largest value within capacity w when every item can be used any number of times.",
    ],
    ["Base case", "DP[0] = 0"],
    ["Recurrence", "DP[w] = max(DP[w−1], value[i] + DP[w−weight[i]]) over all items that fit"],
  ],
  fields: {
    items: {
      type: "rows",
      label: "Items",
      rowName: "Item",
      maxLength: 6,
      columns: [
        { key: "weight", label: "Weight", min: 1, max: 20 },
        { key: "value", label: "Value", min: 0, max: 99 },
      ],
      default: [
        { weight: 2, value: 3 },
        { weight: 3, value: 5 },
        { weight: 5, value: 9 },
      ],
    },
    capacity: { type: "int", label: "Capacity", default: 9, min: 0, max: 30 },
  },
  run({ items, capacity }, recorder) {
    const choices = items.map(({ weight, value }, i) => ({
      size: weight ?? 1,
      value: value ?? 0,
      name: `Item ${i + 1}`,
    }));
    return fillRow(capacity, choices, recorder, {
      title: "DP[w]",
      columns: "Capacity",
      base: "Nothing fits into capacity 0, so its value is 0.",
      lines: { base: [1, 2], choose: [3, 5, 6], store: [4, 7], rebuild: [8] },
      start: (_, previous) => previous,
      index: "w",
      done: "Following the last choices lists the items. The same item can appear more than once.",
      result: (best, used) =>
        `Value ${best}: ${used.length > 0 ? count(used).join(", ") : "no items"}`,
    });
  },
});

export const rodCutting = defineAlgorithm({
  pseudocode: [
    "ROD-CUTTING(price, n)",
    "  DP[0] ← 0",
    "  for len ← 1 to n",
    "    for first ← 1 to len",
    "      if price[first] + DP[len − first] > DP[len]",
    "        DP[len] ← that value; cut[len] ← first",
    "  follow cut from n down to 0 to list the pieces",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "DP[len] is the best price for a rod of this length after cutting it optimally."],
    ["Base case", "DP[0] = 0"],
    ["Recurrence", "DP[len] = max(price[first] + DP[len−first]) for first = 1 … len"],
  ],
  fields: {
    prices: arrayField([1, 5, 8, 9, 10, 17, 17, 20], {
      label: "Price of length 1, 2, 3, …",
      min: 0,
      max: 99,
      maxLength: 12,
      help: "Up to 12 prices. Their number is the length of the rod.",
    }),
  },
  run({ prices }, recorder) {
    const choices = prices.map((value, i) => ({ size: i + 1, value, name: `Piece of ${i + 1}` }));
    return fillRow(prices.length, choices, recorder, {
      title: "DP[len]",
      columns: "Length",
      base: "A rod of length 0 is worth 0.",
      lines: { base: [1, 2], choose: [3, 4, 5], store: [6], rebuild: [7] },
      start: () => 0,
      index: "len",
      done: "Following the cuts from the full length lists the pieces.",
      result: (best, used) =>
        `Price ${best}${used.length > 0 ? `: lengths ${used.map((u) => u.size).join(" + ")}` : ""}`,
    });
  },
});

export const partitionEqualSubsetSum = defineAlgorithm({
  pseudocode: [
    "PARTITION(A)",
    "  if the sum of A is odd: return false",
    "  half ← sum / 2",
    "  DP[0] ← true; DP[s] ← false for s > 0",
    "  for each number a in A",
    "    for s ← half down to a",
    "      if DP[s − a]: DP[s] ← true",
    "  return DP[half]; the numbers that reached it are one part",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "After some numbers, DP[s] says whether a subset of them adds up to s."],
    [
      "Direction",
      "s runs downward, so DP[s − a] still describes the state before a. Upward, a number could be used twice.",
    ],
  ],
  fields: {
    values: arrayField([1, 5, 11, 5], {
      label: "Numbers",
      min: 1,
      max: 15,
      maxLength: 8,
      help: "Up to 8 positive integers, at most 15 each.",
    }),
  },
  run({ values }, recorder) {
    const sum = values.reduce((a, b) => a + b, 0);
    const half = Math.floor(sum / 2);
    const table = new DpTable({
      title: "DP[s]",
      corner: "Sum",
      columns: Array.from({ length: half + 1 }, (_, s) => s),
      rows: ["Reachable"],
    });
    /** Index of the number with which a sum first became reachable. */
    const reachedBy = new Map<number, number>([[0, -1]]);
    for (let s = 0; s <= half; s++)
      table.set(0, s, s === 0 ? "T" : "F", s === 0 ? "The empty subset." : "Not reachable yet.");
    const numbers = (marks: ReadonlyMap<number, "current" | "done" | "path">) => ({
      kind: "array" as const,
      title: "Numbers",
      cells: values.map((value, i) => ({ value, tone: marks.get(i) ?? ("idle" as const) })),
    });
    if (sum % 2 === 1) {
      recorder.step(() => ({
        op: "Odd sum",
        lines: [1, 2],
        text: `The numbers add up to ${sum}. An odd total cannot be split into two equal whole sums.`,
        vars: { sum },
        result: "No equal partition",
        views: [table.view(), numbers(new Map())],
      }));
      return null;
    }
    recorder.step(() => ({
      op: "Base case",
      lines: [1, 2, 3, 4],
      text: `The numbers add up to ${sum}, so each part needs ${half}. Without any number, only the sum 0 is reachable.`,
      vars: { sum, half },
      views: [table.view([[0, 0, "current"]]), numbers(new Map())],
    }));
    for (const [i, a] of values.entries()) {
      for (let s = half; s >= a; s--) {
        const wasReachable = reachedBy.has(s);
        const canReach = reachedBy.has(s - a);
        if (!wasReachable && canReach) {
          reachedBy.set(s, i);
          table.set(0, s, "T", `${a} added to a subset with sum ${s - a}.`);
        }
        recorder.step(() => ({
          op: wasReachable ? "Already reachable" : canReach ? "Reachable" : "Not reachable",
          lines: [5, 6, 7],
          text: wasReachable
            ? `${s} can already be reached without ${a}.`
            : canReach
              ? `Adding ${a} to a subset with sum ${s - a} gives ${s}.`
              : `${s - a} cannot be reached yet, so ${a} does not help to reach ${s}.`,
          vars: { a, s, half },
          views: [
            table.view([
              [0, s - a, "compare"],
              [0, s, "current"],
            ]),
            numbers(new Map([[i, "current"]])),
          ],
        }));
      }
      if (a > half)
        recorder.step(() => ({
          op: "Too large",
          lines: [5, 6],
          text: `${a} is larger than ${half}, so no part can contain it.`,
          vars: { a, half },
          views: [table.view(), numbers(new Map([[i, "current"]]))],
        }));
    }
    if (!reachedBy.has(half)) {
      recorder.step(() => ({
        op: "Finished",
        lines: [8],
        text: `No subset adds up to ${half}.`,
        vars: { half },
        result: "No equal partition",
        views: [table.view([[0, half, "bad"]]), numbers(new Map())],
      }));
      return null;
    }
    const part: number[] = [];
    for (let s = half; s > 0;) {
      const i = reachedBy.get(s) ?? -1;
      part.unshift(i);
      s -= values[i] ?? s;
    }
    const first = part.map((i) => values[i] ?? 0);
    const second = values.filter((_, i) => !part.includes(i));
    const join = (list: readonly number[]) => (list.length > 0 ? list.join(" + ") : "0");
    recorder.step(() => ({
      op: "Finished",
      lines: [8],
      text: "Each sum remembers the number that first reached it. Following these back from the half gives one part.",
      vars: { half },
      result: `${join(first)} = ${join(second)} = ${half}`,
      views: [
        table.view([[0, half, "path"]]),
        numbers(new Map(part.map((i) => [i, "path"] as const))),
      ],
    }));
    return part;
  },
});
