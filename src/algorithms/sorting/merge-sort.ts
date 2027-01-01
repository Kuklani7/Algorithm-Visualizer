import { arrayField, ArrayTrace, SORT_EXAMPLE } from "@/algorithms/shared/array-trace";
import { RecursionTree, sliceLabel } from "@/algorithms/shared/recursion-tree";
import { defineAlgorithm } from "@/engine/execute";
import type { ArrayView } from "@/types/view";

export const mergeSort = defineAlgorithm({
  pseudocode: [
    "MERGE-SORT(A, lo, hi)",
    "  if lo ≥ hi: return",
    "  mid ← ⌊(lo + hi) / 2⌋",
    "  MERGE-SORT(A, lo, mid)",
    "  MERGE-SORT(A, mid + 1, hi)",
    "  copy A[lo..hi] into B",
    "  while both halves of B have values left",
    "    write the smaller front value to A",
    "    (on a tie, take it from the left half)",
    "  write whatever remains to A",
  ],
  legend: [
    ["idle", "Untouched"],
    ["g0", "Left half"],
    ["g1", "Right half"],
    ["compare", "Compared"],
    ["current", "Written"],
    ["done", "Merged"],
  ],
  fields: { values: arrayField(SORT_EXAMPLE) },
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const tree = new RecursionTree();

    const sort = (lo: number, hi: number) => {
      tree.enter(sliceLabel(t.values.slice(lo, hi + 1)));
      const ranges = [{ from: lo, to: hi, label: `${lo}..${hi}` }];
      if (lo >= hi) {
        t.step({
          op: "Base case",
          lines: [1, 2],
          text: `A single value, ${t.at(lo)}, is already sorted.`,
          vars: { lo, hi },
          marks: { [lo]: "current" },
          ranges,
          views: [tree.view()],
        });
        tree.leave();
        return;
      }
      const mid = Math.floor((lo + hi) / 2);
      const halves = [
        { from: lo, to: mid, label: "left" },
        { from: mid + 1, to: hi, label: "right" },
      ];
      const sides = Object.fromEntries(
        Array.from({ length: hi - lo + 1 }, (_, i) => [
          lo + i,
          lo + i <= mid ? ("g0" as const) : ("g1" as const),
        ]),
      );
      t.step({
        op: "Divide",
        lines: [1, 3],
        text: `Split indices ${lo} to ${hi} after index ${mid} and sort each half.`,
        vars: { lo, mid, hi },
        marks: sides,
        ranges: halves,
        views: [tree.view()],
      });
      sort(lo, mid);
      sort(mid + 1, hi);

      const buffer = t.items.slice(lo, hi + 1);
      const split = mid - lo + 1;
      let left = 0;
      let right = split;
      const auxiliary = (marks: Record<number, "compare"> = {}): ArrayView => ({
        kind: "array",
        title: "Auxiliary array B",
        cells: buffer.map(({ value }, i) => ({
          value,
          tone: marks[i] ?? (i < split ? (i < left ? "off" : "g0") : i < right ? "off" : "g1"),
        })),
      });
      t.step({
        op: "Copy",
        lines: [6],
        text: `Both halves are sorted. They are copied to B so that A can be overwritten.`,
        vars: { lo, mid, hi },
        marks: sides,
        ranges: halves,
        views: [auxiliary(), tree.view()],
      });

      for (let k = lo; k <= hi; k++) {
        const a = left < split ? buffer[left] : undefined;
        const b = buffer[right];
        // Taking the left value on ties is what makes the sort stable.
        const takeRight = a && b ? t.less(b.value, a.value) : !a;
        const chosen = takeRight ? b : a;
        if (!chosen) break;
        const view = auxiliary(a && b ? { [left]: "compare", [right]: "compare" } : {});
        t.write(k, chosen);
        if (takeRight) right++;
        else left++;
        t.step({
          op: a && b ? "Merge" : "Copy the rest",
          lines: a && b ? (a.value === b.value ? [7, 8, 9] : [7, 8]) : [10],
          text:
            a && b
              ? a.value === b.value
                ? `Both fronts are ${a.value}. The left one goes first, which keeps equal values in their original order.`
                : `${chosen.value} is smaller than ${(takeRight ? a : b).value}, so it goes to index ${k}.`
              : `Only one half has values left, so ${chosen.value} goes to index ${k}.`,
          vars: { lo, mid, hi, k },
          marks: {
            ...Object.fromEntries(
              Array.from({ length: k - lo }, (_, i) => [lo + i, "done" as const]),
            ),
            [k]: "current",
          },
          ranges,
          views: [view, tree.view()],
        });
      }
      tree.leave(sliceLabel(t.values.slice(lo, hi + 1)));
    };
    if (t.length > 0) sort(0, t.length - 1);
    return t.finishSort([1]);
  },
});
