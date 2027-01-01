import {
  arrayField,
  ArrayTrace,
  SORT_EXAMPLE,
  SORT_LEGEND,
  type ArrayStep,
} from "@/algorithms/shared/array-trace";
import { heapTree } from "@/algorithms/shared/heap-view";
import { defineAlgorithm } from "@/engine/execute";

export const heapSort = defineAlgorithm({
  pseudocode: [
    "HEAP-SORT(A)",
    "  for i ← ⌊n / 2⌋ − 1 down to 0: SIFT-DOWN(i, n)",
    "  for end ← n − 1 down to 1",
    "    swap A[0] and A[end]",
    "    SIFT-DOWN(0, end)",
    "",
    "SIFT-DOWN(i, size)",
    "  while i has a child inside the heap",
    "    c ← the larger child of i",
    "    if A[i] ≥ A[c]: return",
    "    swap A[i] and A[c]; i ← c",
  ],
  legend: SORT_LEGEND.map(([tone, label]) => [
    tone,
    tone === "current" ? "Node being sifted" : tone === "idle" ? "In the heap" : label,
  ]),
  facts: [["Array as tree", "The children of index i are at 2i + 1 and 2i + 2."]],
  fields: { values: arrayField(SORT_EXAMPLE) },
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const n = t.length;
    let size = n;
    const step = ({ marks = {}, ...rest }: ArrayStep) =>
      t.step({
        ...rest,
        marks,
        views: [heapTree(t.values, size, (i) => marks[i] ?? "idle", "stage")],
        ...(size > 0 && size < n && { ranges: [{ from: 0, to: size - 1, label: "heap" }] }),
      });

    const siftDown = (start: number) => {
      let i = start;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= size) return;
        const right = left + 1;
        const c = right < size && t.less(t.at(left), t.at(right)) ? right : left;
        const [a, b] = [t.at(i), t.at(c)];
        const violated = t.less(a, b);
        step({
          op: "Compare with child",
          lines: [7, 8, 9, 10],
          text: violated
            ? `The larger child, ${b}, is greater than ${a}, which breaks the heap order.`
            : `${a} is at least as large as its children, so the heap order holds here.`,
          vars: { i, c, size },
          marks: { [i]: "current", [c]: "compare" },
        });
        if (!violated) return;
        t.swap(i, c);
        step({
          op: "Sift down",
          lines: [11],
          text: `${a} and ${b} change places, and ${a} continues from index ${c}.`,
          vars: { i, c, size },
          marks: { [i]: "bad", [c]: "current" },
        });
        i = c;
      }
    };

    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
      step({
        op: "Heapify",
        lines: [2],
        text: `Index ${i} has children, so ${t.at(i)} is sifted down until its subtree is a heap.`,
        vars: { i, size },
        marks: { [i]: "current" },
      });
      siftDown(i);
    }
    if (n > 1)
      step({
        op: "Heap built",
        lines: [2],
        text: `The array is a max-heap, so the largest value, ${t.at(0)}, is at the root.`,
      });
    for (let end = n - 1; end > 0; end--) {
      const max = t.at(0);
      t.swap(0, end);
      size = end;
      t.settle(end, end, "done");
      step({
        op: "Extract maximum",
        lines: [3, 4],
        text: `The maximum ${max} moves to index ${end} and leaves the heap. ${t.at(0)} is now at the root and may be out of place.`,
        vars: { end, size },
        marks: { 0: "current" },
      });
      siftDown(0);
    }
    size = 0;
    return t.finishSort([1]);
  },
});
