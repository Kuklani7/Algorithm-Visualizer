import { arrayField, ArrayTrace } from "@/algorithms/shared/array-trace";
import { defineAlgorithm } from "@/engine/execute";
import type { ArrayView, TableView } from "@/types/view";

const MAX_RANGE = 40;

export const countingSort = defineAlgorithm({
  pseudocode: [
    "COUNTING-SORT(A)",
    "  C ← zeros for every value from min to max",
    "  for each x in A: C[x − min] ← C[x − min] + 1",
    "  for v ← 1 to max − min: C[v] ← C[v] + C[v − 1]",
    "  for j ← n − 1 down to 0",
    "    C[A[j] − min] ← C[A[j] − min] − 1",
    "    B[C[A[j] − min]] ← A[j]",
    "  copy B into A",
  ],
  legend: [
    ["idle", "Input"],
    ["current", "Value being handled"],
    ["compare", "Count being used"],
    ["done", "Placed"],
  ],
  facts: [["Offset", "Value x is counted at position x − min, so negative values work too."]],
  fields: {
    values: arrayField([4, -1, 2, 4, 0, 2, 7, -1], {
      help: `Up to 24 whole numbers whose range (max − min + 1) is at most ${MAX_RANGE}.`,
    }),
  },
  check({ values }) {
    const range = Math.max(...values) - Math.min(...values) + 1;
    return values.length > 0 && range > MAX_RANGE
      ? {
          message: `These values span a range of ${range}, and counting sort needs one counter for each. This view allows at most ${MAX_RANGE}. With few values and a wide range, a comparison sort is the better choice.`,
          suggestions: ["merge-sort", "radix-sort"],
        }
      : null;
  },
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    if (t.length === 0) return t.finishSort([1]);
    const min = Math.min(...values);
    const range = Math.max(...values) - min + 1;
    const counts = Array.from({ length: range }, () => 0);
    const output: (typeof t.items)[number][] = [];
    let title = "Counts C";
    const views = (mark?: number, placed?: number): (TableView | ArrayView)[] => [
      {
        kind: "table",
        title,
        corner: "Value",
        columns: counts.map((_, i) => String(i + min)),
        rows: [
          {
            label: "C",
            cells: counts.map((c, i) =>
              i === mark ? { value: String(c), tone: "compare" } : { value: String(c) },
            ),
          },
        ],
      },
      {
        kind: "array",
        title: "Output B",
        cells: t.items.map((_, i) => {
          const item = output[i];
          return item ? { value: item.value, tone: i === placed ? "current" : "done" } : null;
        }),
      },
    ];

    t.step({
      op: "Initialize",
      lines: [1, 2],
      text: `Values run from ${min} to ${min + range - 1}, so ${range} counters are needed.`,
      vars: { min, range },
      views: views(),
    });
    t.items.forEach(({ value }, i) => {
      const at = value - min;
      counts[at] = (counts[at] ?? 0) + 1;
      t.step({
        op: "Count",
        lines: [3],
        text: `Another ${value} was found. Its count is now ${counts[at]}.`,
        formula: `C[${value} − ${min < 0 ? `(${min})` : min}] = C[${at}] = ${counts[at]}`,
        vars: { min },
        marks: { [i]: "current" },
        views: views(at),
      });
    });
    title = "Cumulative counts C";
    for (let v = 1; v < range; v++) {
      const [own, before] = [counts[v] ?? 0, counts[v - 1] ?? 0];
      counts[v] = own + before;
      t.step({
        op: "Accumulate",
        lines: [4],
        text: `${counts[v]} ${counts[v] === 1 ? "value is" : "values are"} at most ${v + min}.`,
        formula: `${own} + ${before} = ${counts[v]}`,
        vars: { min, v },
        views: views(v),
      });
    }
    for (let j = t.length - 1; j >= 0; j--) {
      const item = t.item(j);
      const at = item.value - min;
      const position = (counts[at] ?? 1) - 1;
      counts[at] = position;
      output[position] = item;
      t.counters.writes++;
      t.step({
        op: "Place",
        lines: [5, 6, 7],
        text: `${item.value} goes to index ${position} of B. Working from right to left keeps equal values in their original order.`,
        vars: { min, j },
        marks: { [j]: "current" },
        views: views(at, position),
      });
    }
    output.forEach((item, i) => t.write(i, item));
    return t.finishSort([8]);
  },
});

export const radixSort = defineAlgorithm({
  pseudocode: [
    "RADIX-SORT(A)",
    "  for place ← 1, 10, 100, … while max ≥ place",
    "    make ten empty buckets, 0 to 9",
    "    for each x in A, left to right",
    "      append x to bucket ⌊x / place⌋ mod 10",
    "    A ← all buckets joined, 0 to 9",
  ],
  legend: [
    ["idle", "Input"],
    ["current", "Value being handled"],
    ["done", "Collected"],
  ],
  fields: {
    values: arrayField([170, 45, 75, 90, 802, 24, 2, 66], {
      min: 0,
      max: 9999,
      help: "Up to 24 whole numbers from 0 to 9999. Negative numbers have no digit order that this version supports.",
    }),
  },
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const max = Math.max(0, ...values);
    const names = ["ones", "tens", "hundreds", "thousands"];
    for (let place = 1, d = 0; max >= place && t.length > 0; place *= 10, d++) {
      const buckets: (typeof t.items)[number][][] = Array.from({ length: 10 }, () => []);
      const views = (active?: number) => [
        {
          kind: "buckets" as const,
          title: `Buckets by ${names[d]} digit`,
          buckets: buckets.map((items, i) => ({
            label: String(i),
            tone: i === active ? ("current" as const) : ("idle" as const),
            items: items.map((item) => ({ label: String(item.value) })),
          })),
        },
      ];
      t.settled.clear();
      t.step({
        op: "New digit",
        lines: [2, 3],
        text: `This pass looks only at the ${names[d]} digit.`,
        vars: { place },
        views: views(),
      });
      t.items.forEach((item, i) => {
        const digit = Math.floor(item.value / place) % 10;
        buckets[digit]?.push(item);
        t.step({
          op: "Distribute",
          lines: [4, 5],
          text: `The ${names[d]} digit of ${item.value} is ${digit}, so it joins bucket ${digit}.`,
          formula: `⌊${item.value} / ${place}⌋ mod 10 = ${digit}`,
          vars: { place, digit },
          marks: { [i]: "current" },
          views: views(digit),
        });
      });
      buckets.flat().forEach((item, i) => t.write(i, item));
      t.settle(0, t.length - 1, "done");
      t.step({
        op: "Collect",
        lines: [6],
        text: `The buckets are joined in order. Values are now sorted by their last ${d + 1} ${d === 0 ? "digit" : "digits"}, because ties keep the order of the previous pass.`,
        vars: { place },
        views: views(),
      });
    }
    return t.finishSort([1]);
  },
});
