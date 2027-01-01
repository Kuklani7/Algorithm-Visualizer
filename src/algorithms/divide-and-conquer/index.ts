import { arrayField, ArrayTrace, SORT_LEGEND } from "@/algorithms/shared/array-trace";
import { partition, PARTITION_LINES, PIVOT_FIELD } from "@/algorithms/shared/partition";
import { RecursionTree, sliceLabel } from "@/algorithms/shared/recursion-tree";
import { defineAlgorithm } from "@/engine/execute";
import type { Tone } from "@/types/view";
import { createRandom } from "@/utils/random";

const range = (from: number, to: number, tone: Tone): Record<number, Tone> =>
  Object.fromEntries(
    Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => [from + i, tone]),
  );

export const quickSelect = defineAlgorithm({
  pseudocode: [
    "QUICK-SELECT(A, lo, hi, k)",
    "  if lo = hi: return A[lo]",
    "  p ← PARTITION(A, lo, hi)",
    "  if p = k: return A[p]",
    "  if k < p: return QUICK-SELECT(A, lo, p − 1, k)",
    "  else: return QUICK-SELECT(A, p + 1, hi, k)",
    "",
    ...PARTITION_LINES,
  ],
  legend: [
    ...SORT_LEGEND.filter(([tone]) => tone !== "done"),
    ["off", "Discarded"],
    ["done", "Answer"],
  ],
  fields: {
    values: arrayField([38, 27, 43, 3, 9, 82, 10, 55, 19], { minLength: 1 }),
    k: { type: "int", label: "k (1 = smallest)", default: 4, min: 1, max: 24 },
    pivot: PIVOT_FIELD,
    seed: {
      type: "int",
      label: "Random pivot seed",
      default: 1,
      min: 0,
      max: 9999,
      help: "Used only by the random pivot strategy.",
    },
  },
  check: ({ values, k }) =>
    k > values.length
      ? {
          message: `There is no value number ${k} in an array of ${values.length}. Choose k between 1 and ${values.length}.`,
        }
      : null,
  run({ values, k, pivot: strategy, seed }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const tree = new RecursionTree();
    const random = createRandom(seed);
    const index = k - 1;
    const views = () => [tree.view()];
    const finish = (at: number, line: number) => {
      t.settle(at, at, "done");
      const value = t.at(at);
      for (let depth = tree.depth; depth > 0; depth--) tree.leave(String(value));
      t.step({
        op: "Finished",
        lines: [line],
        text: `Exactly ${index} ${index === 1 ? "position lies" : "positions lie"} before index ${at}, so ${value} is number ${k} in sorted order.`,
        vars: { k },
        result: `Value number ${k} is ${value}`,
        views: views(),
      });
      return value;
    };
    const select = (lo: number, hi: number): number => {
      tree.enter(sliceLabel(t.values.slice(lo, hi + 1)));
      if (lo === hi) return finish(lo, 2);
      const p = partition(t, lo, hi, { strategy, random, line: 8, views });
      if (p === index) return finish(p, 4);
      const goLeft = index < p;
      const [from, to] = goLeft ? [p, hi] : [lo, p];
      t.settle(from, to, "off");
      t.step({
        op: "Discard",
        lines: [goLeft ? 5 : 6],
        text: `The wanted index is ${index}, ${goLeft ? "left" : "right"} of the pivot at ${p}. Indices ${from} to ${to} are discarded.`,
        vars: { lo, hi, p, k },
        ranges: [
          goLeft ? { from: lo, to: p - 1, label: "keep" } : { from: p + 1, to: hi, label: "keep" },
        ],
        views: views(),
      });
      return goLeft ? select(lo, p - 1) : select(p + 1, hi);
    };
    return select(0, t.length - 1);
  },
});

export const countInversions = defineAlgorithm({
  pseudocode: [
    "COUNT(A, lo, hi)",
    "  if lo ≥ hi: return 0",
    "  mid ← ⌊(lo + hi) / 2⌋",
    "  left ← COUNT(A, lo, mid)",
    "  right ← COUNT(A, mid + 1, hi)",
    "  split ← 0; merge the sorted halves:",
    "    if the left front ≤ the right front: take it",
    "    else take the right front, and",
    "      split ← split + values left in the left half",
    "  return left + right + split",
  ],
  legend: [
    ["idle", "Untouched"],
    ["g0", "Left half"],
    ["g1", "Right half"],
    ["compare", "Forms inversions"],
    ["current", "Taken"],
    ["done", "Merged"],
  ],
  facts: [["Inversion", "A pair i < j with A[i] > A[j]. Equal values do not count."]],
  fields: { values: arrayField([5, 3, 8, 1, 9, 2, 7]) },
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const tree = new RecursionTree();
    let found = 0;
    const count = (lo: number, hi: number): number => {
      tree.enter(sliceLabel(t.values.slice(lo, hi + 1)));
      const vars = { lo, hi, "split found": found };
      if (lo >= hi) {
        t.step({
          op: "Base case",
          lines: [1, 2],
          text: `A single value has no pairs, so it has 0 inversions.`,
          vars,
          marks: { [lo]: "current" },
          views: [tree.view()],
        });
        tree.leave("0");
        return 0;
      }
      const mid = Math.floor((lo + hi) / 2);
      const halves = [
        { from: lo, to: mid, label: "left" },
        { from: mid + 1, to: hi, label: "right" },
      ];
      const sides = { ...range(lo, mid, "g0"), ...range(mid + 1, hi, "g1") };
      t.step({
        op: "Divide",
        lines: [1, 3],
        text: `Inversions are inside the left half, inside the right half, or split across both.`,
        vars,
        marks: sides,
        ranges: halves,
        views: [tree.view()],
      });
      const left = count(lo, mid);
      const right = count(mid + 1, hi);

      const a = t.items.slice(lo, mid + 1);
      const b = t.items.slice(mid + 1, hi + 1);
      const merged: typeof a = [];
      let split = 0;
      const buffers = (marksA: Record<number, Tone> = {}) => [
        {
          kind: "array" as const,
          title: "Left half",
          cells: a.map(({ value }, i) => ({ value, tone: marksA[i] ?? ("g0" as Tone) })),
        },
        {
          kind: "array" as const,
          title: "Right half",
          cells: b.map(({ value }) => ({ value, tone: "g1" as Tone })),
        },
        {
          kind: "array" as const,
          title: "Merged",
          cells: Array.from({ length: hi - lo + 1 }, (_, i) => {
            const item = merged[i];
            return item ? { value: item.value, tone: "done" as Tone } : null;
          }),
        },
        tree.view(),
      ];
      while (a.length > 0 || b.length > 0) {
        const [x, y] = [a[0], b[0]];
        const takeRight = y !== undefined && (x === undefined || t.less(y.value, x.value));
        if (takeRight && x) {
          split += a.length;
          found += a.length;
          t.step({
            op: "Split inversions",
            lines: [8, 9],
            text: `${y.value} is smaller than ${x.value} and everything after it in the left half, which gives ${a.length} split ${a.length === 1 ? "inversion" : "inversions"}.`,
            formula: `split = ${split - a.length} + ${a.length} = ${split}`,
            vars: { lo, mid, hi, split, "split found": found },
            marks: sides,
            ranges: halves,
            views: buffers(range(0, a.length - 1, "compare")),
          });
        }
        const item = takeRight ? b.shift() : a.shift();
        if (item) merged.push(item);
        if (item && !(takeRight && x))
          t.step({
            op: "Take",
            lines: x && y ? [7] : [6],
            text:
              x && y
                ? `${item.value} is not larger than ${y.value}, so it forms no split inversion with what is left.`
                : `Only one half has values left, so ${item.value} forms no new inversion.`,
            vars: { lo, mid, hi, split, "split found": found },
            marks: sides,
            ranges: halves,
            views: buffers(),
          });
      }
      merged.forEach((item, i) => t.write(lo + i, item));
      const total = left + right + split;
      tree.leave(String(total));
      t.step({
        op: "Combine",
        lines: [10],
        text: `The left half has ${left}, the right half has ${right}, and ${split} ${split === 1 ? "is" : "are"} split between them.`,
        formula: `${left} + ${right} + ${split} = ${total}`,
        vars: { lo, hi, "split found": found },
        marks: range(lo, hi, "done"),
        views: [tree.view()],
      });
      return total;
    };
    const total = t.length > 0 ? count(0, t.length - 1) : 0;
    t.settle(0, t.length - 1, "done");
    t.step({
      op: "Finished",
      lines: [10],
      text:
        total === 0
          ? "No pair is out of order."
          : "The array is sorted as a side effect, and every inversion was counted exactly once.",
      result: `${total} ${total === 1 ? "inversion" : "inversions"}`,
      views: [tree.view()],
    });
    return total;
  },
});

interface Best {
  readonly from: number;
  readonly to: number;
  readonly sum: number;
}

export const maximumSubarray = defineAlgorithm({
  pseudocode: [
    "MAX-SUBARRAY(A, lo, hi)",
    "  if lo = hi: return A[lo]",
    "  mid ← ⌊(lo + hi) / 2⌋",
    "  left ← MAX-SUBARRAY(A, lo, mid)",
    "  right ← MAX-SUBARRAY(A, mid + 1, hi)",
    "  crossing ← best sum ending at mid",
    "             + best sum starting at mid + 1",
    "  return the largest of left, right, crossing",
  ],
  legend: [
    ["idle", "Outside the current range"],
    ["g0", "Best in the left half"],
    ["g1", "Best in the right half"],
    ["compare", "Crossing candidate"],
    ["done", "Best"],
  ],
  fields: { values: arrayField([-2, 1, -3, 4, -1, 2, 1, -5, 4], { minLength: 1 }) },
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const tree = new RecursionTree();
    const solve = (lo: number, hi: number): Best => {
      tree.enter(sliceLabel(values.slice(lo, hi + 1)));
      const vars = { lo, hi };
      if (lo === hi) {
        const sum = t.at(lo);
        t.step({
          op: "Base case",
          lines: [1, 2],
          text: `The only nonempty subarray here is ${sum} itself.`,
          vars,
          marks: { [lo]: "current" },
          views: [tree.view()],
        });
        tree.leave(String(sum));
        return { from: lo, to: lo, sum };
      }
      const mid = Math.floor((lo + hi) / 2);
      const halves = [
        { from: lo, to: mid, label: "left" },
        { from: mid + 1, to: hi, label: "right" },
      ];
      t.step({
        op: "Divide",
        lines: [1, 3],
        text: `The best subarray lies in the left half, in the right half, or crosses the middle.`,
        vars: { ...vars, mid },
        marks: { ...range(lo, mid, "g0"), ...range(mid + 1, hi, "g1") },
        ranges: halves,
        views: [tree.view()],
      });
      const left = solve(lo, mid);
      const right = solve(mid + 1, hi);

      const extend = (start: number, end: number, direction: 1 | -1) => {
        let sum = 0;
        let best = { at: start, sum: -Infinity };
        for (let i = start; i !== end + direction; i += direction) {
          sum += t.at(i);
          if (t.less(best.sum, sum)) best = { at: i, sum };
        }
        return best;
      };
      const down = extend(mid, lo, -1);
      const up = extend(mid + 1, hi, 1);
      const crossing: Best = { from: down.at, to: up.at, sum: down.sum + up.sum };
      const candidates = {
        kind: "table" as const,
        title: "Candidates",
        columns: ["Left", "Right", "Crossing"],
        rows: [
          { label: "Sum", cells: [left, right, crossing].map((c) => ({ value: String(c.sum) })) },
          {
            label: "Indices",
            cells: [left, right, crossing].map((c) => ({ value: `${c.from}..${c.to}` })),
          },
        ],
      };
      t.step({
        op: "Cross the middle",
        lines: [6, 7],
        text: `The best crossing subarray extends left to index ${crossing.from} and right to index ${crossing.to}.`,
        formula: `${down.sum} + ${up.sum < 0 ? `(${up.sum})` : up.sum} = ${crossing.sum}`,
        vars: { ...vars, mid },
        marks: range(crossing.from, crossing.to, "compare"),
        ranges: halves,
        views: [candidates, tree.view()],
      });
      const best = [left, right, crossing].reduce((a, b) => (b.sum > a.sum ? b : a));
      const name = best === left ? "left" : best === right ? "right" : "crossing";
      tree.leave(String(best.sum));
      t.step({
        op: "Combine",
        lines: [8],
        text: `The ${name} candidate is the best for indices ${lo} to ${hi}.`,
        formula: `max(${left.sum}, ${right.sum}, ${crossing.sum}) = ${best.sum}`,
        vars: { ...vars, mid },
        marks: range(best.from, best.to, "done"),
        views: [candidates, tree.view()],
      });
      return best;
    };
    const best = solve(0, t.length - 1);
    t.settle(best.from, best.to, "done");
    t.step({
      op: "Finished",
      lines: [8],
      text: `The subarray from index ${best.from} to ${best.to} has the largest sum.`,
      result: `Maximum sum ${best.sum}: ${values.slice(best.from, best.to + 1).join(", ")}`,
      views: [tree.view()],
    });
    return best;
  },
});
