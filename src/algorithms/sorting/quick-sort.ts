import { arrayField, ArrayTrace, SORT_EXAMPLE, SORT_LEGEND } from "@/algorithms/shared/array-trace";
import { partition, PARTITION_LINES, PIVOT_FIELD } from "@/algorithms/shared/partition";
import { RecursionTree, sliceLabel } from "@/algorithms/shared/recursion-tree";
import { defineAlgorithm } from "@/engine/execute";
import { createRandom } from "@/utils/random";

export const quickSort = defineAlgorithm({
  pseudocode: [
    "QUICK-SORT(A, lo, hi)",
    "  if lo ≥ hi: return",
    "  p ← PARTITION(A, lo, hi)",
    "  QUICK-SORT(A, lo, p − 1)",
    "  QUICK-SORT(A, p + 1, hi)",
    "",
    ...PARTITION_LINES,
  ],
  legend: SORT_LEGEND,
  fields: {
    values: arrayField(SORT_EXAMPLE),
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
  run({ values, pivot: strategy, seed }, recorder) {
    const t = new ArrayTrace(values, recorder);
    const tree = new RecursionTree();
    const random = createRandom(seed);
    const views = () => [tree.view()];
    const sort = (lo: number, hi: number) => {
      if (lo > hi) return;
      tree.enter(sliceLabel(t.values.slice(lo, hi + 1)));
      if (lo === hi) {
        t.settle(lo, lo, "done");
        t.step({
          op: "Base case",
          lines: [1, 2],
          text: `${t.at(lo)} is alone in its range, so it is in its final position.`,
          vars: { lo, hi },
          marks: { [lo]: "current" },
          views: views(),
        });
      } else {
        const p = partition(t, lo, hi, { strategy, random, line: 7, views });
        t.settle(p, p, "done");
        sort(lo, p - 1);
        sort(p + 1, hi);
      }
      tree.leave();
    };
    sort(0, t.length - 1);
    return { ...t.finishSort([1]), depth: tree.maxDepth };
  },
});
