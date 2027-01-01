import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import { RecursionTree } from "@/algorithms/shared/recursion-tree";
import { defineAlgorithm } from "@/engine/execute";
import type { Issue } from "@/types/algorithm";

const NAIVE_LIMIT = 8;
const NAIVE_FIXES: Issue["fixes"] = [
  { label: `Use n = ${NAIVE_LIMIT}`, patch: { n: NAIVE_LIMIT } },
  { label: "Use memoization", patch: { method: "memo" } },
];

export const fibonacci = defineAlgorithm({
  pseudocode: [
    "NAIVE(n)",
    "  if n ≤ 1: return n",
    "  return NAIVE(n − 1) + NAIVE(n − 2)",
    "",
    "MEMO(n)",
    "  if n is in the cache: return cache[n]",
    "  if n ≤ 1: return n",
    "  cache[n] ← MEMO(n − 1) + MEMO(n − 2)",
    "  return cache[n]",
    "",
    "TABLE(n)",
    "  F[0] ← 0; F[1] ← 1",
    "  for i ← 2 to n: F[i] ← F[i − 1] + F[i − 2]",
    "  return F[n]",
    "",
    "ROLLING(n)",
    "  a ← 0; b ← 1",
    "  repeat n times: (a, b) ← (b, a + b)",
    "  return a",
  ],
  legend: [
    ...DP_LEGEND.slice(0, 2),
    ["frontier", "Waiting call"],
    ["done", "Returned"],
    ["path", "Cache hit"],
    ["bad", "Repeated work"],
  ],
  facts: [
    ["State", "F(n) is the n-th Fibonacci number."],
    ["Base cases", "F(0) = 0, F(1) = 1"],
    ["Recurrence", "F(n) = F(n − 1) + F(n − 2)"],
  ],
  fields: {
    n: { type: "int", label: "n", default: 6, min: 0, max: 20 },
    method: {
      type: "select",
      label: "Method",
      default: "memo",
      options: [
        { value: "naive", label: "Naive recursion" },
        { value: "memo", label: "Memoization" },
        { value: "table", label: "Tabulation" },
        { value: "rolling", label: "Space-optimized" },
      ],
    },
  },
  check: ({ n, method }) =>
    method === "naive" && n > NAIVE_LIMIT
      ? {
          message: `Naive recursion makes an exponential number of calls, so this view limits it to n = ${NAIVE_LIMIT}. Choose a smaller n or one of the other methods.`,
          fixes: NAIVE_FIXES,
        }
      : null,
  run({ n, method }, recorder) {
    if (method === "naive" || method === "memo") {
      const memoize = method === "memo";
      const tree = new RecursionTree("Calls", "stage");
      const cache = new Map<number, number>();
      const seen = new Set<number>();
      const counters = { calls: 0, "cache hits": 0, "repeated calls": 0 };
      const views = () => [
        tree.view(),
        ...(memoize
          ? [
              {
                kind: "table" as const,
                title: "Cache",
                corner: "n",
                columns: Array.from({ length: n + 1 }, (_, i) => String(i)),
                rows: [
                  {
                    label: "F(n)",
                    cells: Array.from({ length: n + 1 }, (_, i) => ({
                      value: cache.get(i)?.toString() ?? null,
                    })),
                  },
                ],
              },
            ]
          : []),
      ];
      const call = (k: number): number => {
        counters.calls++;
        tree.enter(`F(${k})`);
        const hit = memoize ? cache.get(k) : undefined;
        if (hit !== undefined) {
          counters["cache hits"]++;
          tree.leave(String(hit), "path");
          recorder.step(() => ({
            op: "Cache hit",
            lines: [5, 6],
            text: `F(${k}) was computed before. Its value ${hit} comes from the cache without any further calls.`,
            vars: { n: k },
            counters: { ...counters },
            views: views(),
          }));
          return hit;
        }
        const repeated = seen.has(k);
        if (repeated) counters["repeated calls"]++;
        seen.add(k);
        if (k <= 1) {
          if (memoize) cache.set(k, k);
          tree.leave(String(k), repeated ? "bad" : "done");
          recorder.step(() => ({
            op: "Base case",
            lines: memoize ? [7] : [1, 2],
            text: `F(${k}) is ${k} by definition.`,
            vars: { n: k },
            counters: { ...counters },
            views: views(),
          }));
          return k;
        }
        recorder.step(() => ({
          op: "Call",
          lines: memoize ? [5, 6, 8] : [1, 3],
          text: repeated
            ? `F(${k}) was already computed elsewhere in the tree, but naive recursion does not remember it and starts over.`
            : `F(${k}) needs F(${k - 1}) and F(${k - 2}).`,
          vars: { n: k },
          counters: { ...counters },
          views: views(),
        }));
        const a = call(k - 1);
        const b = call(k - 2);
        const value = a + b;
        if (memoize) cache.set(k, value);
        tree.leave(String(value), repeated ? "bad" : "done");
        recorder.step(() => ({
          op: "Return",
          lines: memoize ? [8, 9] : [3],
          text: `Both parts of F(${k}) are known.`,
          formula: `F(${k}) = ${a} + ${b} = ${value}`,
          vars: { n: k },
          counters: { ...counters },
          views: views(),
        }));
        return value;
      };
      const value = call(n);
      recorder.step(() => ({
        op: "Finished",
        lines: memoize ? [9] : [2],
        text: memoize
          ? `Each value was computed once, for ${counters.calls} calls in total.`
          : `${counters.calls} calls were made for only ${seen.size} different values of n.`,
        result: `F(${n}) = ${value}`,
        counters: { ...counters },
        views: views(),
      }));
      return { value, calls: counters.calls };
    }

    if (method === "table") {
      const table = new DpTable({
        title: "Table F",
        corner: "i",
        columns: Array.from({ length: n + 1 }, (_, i) => i),
        rows: ["F(i)"],
      });
      const F = [0, 1].slice(0, n + 1);
      F.forEach((v, i) => table.set(0, i, v, `F(${i}) = ${v} is a base case.`));
      recorder.step(() => ({
        op: "Base cases",
        lines: [11, 12],
        text: "The table starts with the values that need no computation.",
        views: [table.view()],
      }));
      for (let i = 2; i <= n; i++) {
        const [a, b] = [F[i - 1] ?? 0, F[i - 2] ?? 0];
        F[i] = a + b;
        const formula = `F(${i}) = F(${i - 1}) + F(${i - 2}) = ${a} + ${b} = ${a + b}`;
        table.set(0, i, a + b, formula);
        recorder.step(() => ({
          op: "Compute",
          lines: [13],
          text: `Both values that F(${i}) depends on are already in the table.`,
          formula,
          vars: { i },
          views: [
            table.view([
              [0, i, "current"],
              [0, i - 1, "compare"],
              [0, i - 2, "compare"],
            ]),
          ],
        }));
      }
      const value = F[n] ?? 0;
      recorder.step(() => ({
        op: "Finished",
        lines: [14],
        text: "Filling the table from left to right needs no recursion.",
        result: `F(${n}) = ${value}`,
        views: [table.view([[0, n, "path"]])],
      }));
      return { value, calls: 0 };
    }

    let [a, b] = [0, 1];
    const views = () => [
      {
        kind: "array" as const,
        title: "Two variables: a, b",
        slot: "stage" as const,
        cells: [
          { value: a, tone: "current" as const },
          { value: b, tone: "compare" as const },
        ],
      },
    ];
    recorder.step(() => ({
      op: "Initialize",
      lines: [16, 17],
      text: "Each value depends on only the two before it, so two variables replace the whole table.",
      vars: { i: 0, a, b },
      views: views(),
    }));
    for (let i = 1; i <= n; i++) {
      const formula = `(a, b) = (${b}, ${a} + ${b}) = (${b}, ${a + b})`;
      [a, b] = [b, a + b];
      recorder.step(() => ({
        op: "Advance",
        lines: [18],
        text: `a now holds F(${i}) and b holds F(${i + 1}).`,
        formula,
        vars: { i, a, b },
        views: views(),
      }));
    }
    recorder.step(() => ({
      op: "Finished",
      lines: [19],
      text: "Only two numbers were ever stored, so the space is O(1).",
      result: `F(${n}) = ${a}`,
      vars: { a, b },
      views: views(),
    }));
    return { value: a, calls: 0 };
  },
});
