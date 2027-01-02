import { arrayField } from "@/algorithms/shared/array-trace";
import { RecursionTree } from "@/algorithms/shared/recursion-tree";
import { defineAlgorithm } from "@/engine/execute";
import type { SequenceView, Tone } from "@/types/view";

const LEGEND: readonly (readonly [Tone, string])[] = [
  ["current", "Running call"],
  ["frontier", "Waiting caller"],
  ["done", "Finished call"],
  ["path", "Complete solution"],
];
const show = (values: readonly number[], [open, close] = ["{", "}"]) =>
  `${open}${values.join(", ")}${close}`;
const solutions = (title: string, items: readonly string[]): SequenceView => ({
  kind: "sequence",
  title,
  items: items.map((label, i) => ({ id: String(i), label, tone: "path" })),
});

export const subsetGeneration = defineAlgorithm({
  pseudocode: [
    "SUBSETS(A, i, chosen)",
    "  if i = n: report chosen; return",
    "  SUBSETS(A, i + 1, chosen)            leave A[i] out",
    "  add A[i] to chosen",
    "  SUBSETS(A, i + 1, chosen)            keep A[i]",
    "  remove A[i] from chosen              backtrack",
  ],
  legend: LEGEND,
  facts: [
    ["Decision", "Level i of the tree decides about A[i], so every leaf is one subset."],
    ["Size", "n values have 2ⁿ subsets. That is why the input is limited to 5 values."],
  ],
  fields: {
    values: arrayField([1, 2, 3], {
      label: "Values",
      maxLength: 5,
      help: "Up to 5 values, which have 32 subsets.",
    }),
  },
  run({ values }, recorder) {
    const tree = new RecursionTree("Decision tree", "stage");
    const chosen: number[] = [];
    const found: number[][] = [];
    const marks = (i: number) => ({
      kind: "array" as const,
      title: "Values",
      cells: values.map((value, k) => ({
        value,
        tone:
          k === i ? ("current" as const) : chosenAt.has(k) ? ("done" as const) : ("idle" as const),
      })),
    });
    const chosenAt = new Set<number>();
    const step = (op: string, lines: number[], text: string, i: number, result?: string) =>
      recorder.step(() => ({
        op,
        lines,
        text,
        ...(result && { result }),
        vars: { i, chosen: show(chosen) },
        counters: { "subsets found": found.length, calls: tree.size },
        views: [
          tree.view(),
          marks(i),
          solutions(
            "Subsets",
            found.map((f) => show(f)),
          ),
        ],
      }));
    const visit = (i: number) => {
      tree.enter(show(chosen));
      const value = values[i];
      if (value === undefined) {
        found.push([...chosen]);
        step(
          "Report",
          [1, 2],
          `Every value has been decided. ${show(chosen)} is subset number ${found.length}.`,
          i,
        );
        tree.leave(undefined, "path");
        return;
      }
      step("Leave out", [1, 3], `First explore all subsets that do not contain ${value}.`, i);
      visit(i + 1);
      chosen.push(value);
      chosenAt.add(i);
      step("Keep", [4, 5], `Now add ${value} and explore all subsets that contain it.`, i);
      visit(i + 1);
      chosen.pop();
      chosenAt.delete(i);
      step(
        "Backtrack",
        [6],
        `Remove ${value} again, so that the caller finds the set as it was.`,
        i,
      );
      tree.leave();
    };
    visit(0);
    step(
      "Finished",
      [2],
      `${values.length} yes-or-no decisions give 2^${values.length} = ${found.length} ${found.length === 1 ? "subset" : "subsets"}.`,
      values.length,
      `${found.length} ${found.length === 1 ? "subset" : "subsets"}`,
    );
    return found;
  },
});

export const permutationGeneration = defineAlgorithm({
  pseudocode: [
    "PERMUTE(A, k)",
    "  if k = n: report A; return",
    "  for i ← k to n − 1",
    "    swap A[k] and A[i]                 choose A[i] for place k",
    "    PERMUTE(A, k + 1)",
    "    swap A[k] and A[i]                 backtrack",
  ],
  legend: LEGEND,
  facts: [
    ["Decision", "Level k of the tree decides which of the remaining values takes place k."],
    ["Size", "n values have n! orders. That is why the input is limited to 4 values."],
    ["Equal values", "They are treated as different, so an order can be reported twice."],
  ],
  fields: {
    values: arrayField([1, 2, 3], {
      label: "Values",
      maxLength: 4,
      help: "Up to 4 values, which have 24 orders.",
    }),
  },
  run({ values }, recorder) {
    const tree = new RecursionTree("Decision tree", "stage");
    const a = [...values];
    const found: number[][] = [];
    const brackets: [string, string] = ["", ""];
    const step = (
      op: string,
      lines: number[],
      text: string,
      k: number,
      marks: Readonly<Record<number, Tone>> = {},
      result?: string,
    ) =>
      recorder.step(() => ({
        op,
        lines,
        text,
        ...(result && { result }),
        vars: { k },
        counters: { "permutations found": found.length, calls: tree.size },
        views: [
          tree.view(),
          {
            kind: "array",
            title: "A",
            cells: a.map((value, i) => ({ value, tone: marks[i] ?? (i < k ? "done" : "idle") })),
          },
          solutions(
            "Permutations",
            found.map((f) => show(f, brackets)),
          ),
        ],
      }));
    const swap = (i: number, k: number) => {
      const [x, y] = [a[i], a[k]];
      if (x === undefined || y === undefined) return;
      a[i] = y;
      a[k] = x;
    };
    const visit = (k: number) => {
      tree.enter(k === 0 ? "start" : a.slice(0, k).join(" "));
      if (k === a.length) {
        found.push([...a]);
        step(
          "Report",
          [1, 2],
          `All places are filled. ${a.length > 0 ? show(a, brackets) : "The empty order"} is permutation number ${found.length}.`,
          k,
        );
        tree.leave(undefined, "path");
        return;
      }
      for (let i = k; i < a.length; i++) {
        swap(k, i);
        step(
          "Choose",
          [3, 4, 5],
          i === k
            ? `Place ${k} keeps ${a[k]}.`
            : `Swapping puts ${a[k]} in place ${k}. The values after it stay available.`,
          k,
          { [k]: "current", ...(i !== k && { [i]: "compare" }) },
        );
        visit(k + 1);
        swap(k, i);
        step(
          "Backtrack",
          [6],
          i === k
            ? `All orders with ${a[k]} in place ${k} are done.`
            : "Undo the swap, so that the next choice starts from the same order.",
          k,
          {
            [k]: "current",
          },
        );
      }
      tree.leave();
    };
    visit(0);
    step(
      "Finished",
      [2],
      `There are ${values.length}! = ${found.length} ways to order ${values.length} ${values.length === 1 ? "value" : "values"}.`,
      0,
      {},
      `${found.length} ${found.length === 1 ? "permutation" : "permutations"}`,
    );
    return found;
  },
});
