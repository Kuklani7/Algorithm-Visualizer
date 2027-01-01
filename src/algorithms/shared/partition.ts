import type { SelectField } from "@/types/input";
import type { View } from "@/types/view";
import { randomInt } from "@/utils/random";
import type { ArrayTrace } from "./array-trace";

export const PIVOT_FIELD: SelectField = {
  type: "select",
  label: "Pivot",
  default: "last",
  options: [
    { value: "first", label: "First element" },
    { value: "last", label: "Last element" },
    { value: "random", label: "Random element" },
    { value: "median", label: "Median of three" },
  ],
};

export const PARTITION_LINES = [
  "PARTITION(A, lo, hi)",
  "  choose a pivot; swap it to A[hi]",
  "  i ← lo",
  "  for j ← lo to hi − 1",
  "    if A[j] < pivot",
  "      swap A[i] and A[j]; i ← i + 1",
  "  swap A[i] and A[hi]; return i",
] as const;

function choosePivot(
  t: ArrayTrace,
  lo: number,
  hi: number,
  strategy: string,
  random: () => number,
): number {
  if (strategy === "first") return lo;
  if (strategy === "random") return randomInt(random, lo, hi);
  if (strategy === "median") {
    const mid = Math.floor((lo + hi) / 2);
    const ranked = [lo, mid, hi].sort((a, b) => t.at(a) - t.at(b));
    return ranked[1] ?? hi;
  }
  return hi;
}

/** Lomuto partition. `line` is the pseudocode line number of PARTITION's first line. */
export function partition(
  t: ArrayTrace,
  lo: number,
  hi: number,
  options: { strategy: string; random: () => number; line: number; views: () => View[] },
): number {
  const { line, views } = options;
  const chosen = choosePivot(t, lo, hi, options.strategy, options.random);
  const pivot = t.at(chosen);
  const ranges = [{ from: lo, to: hi, label: `${lo}..${hi}` }];
  t.step({
    op: "Choose pivot",
    lines: [line, line + 1],
    text: `The pivot is ${pivot}, at index ${chosen}.`,
    vars: { lo, hi, pivot },
    marks: { [chosen]: "current" },
    ranges,
    views: views(),
  });
  if (chosen !== hi) {
    t.swap(chosen, hi);
    t.step({
      op: "Park pivot",
      lines: [line + 1],
      text: `The pivot waits at index ${hi} while the rest is partitioned.`,
      vars: { lo, hi, pivot },
      marks: { [chosen]: "bad", [hi]: "current" },
      ranges,
      views: views(),
    });
  }
  let i = lo;
  for (let j = lo; j < hi; j++) {
    const value = t.at(j);
    const smaller = t.less(value, pivot);
    const target = i;
    if (smaller) {
      if (i !== j) t.swap(i, j);
      i++;
    }
    t.step({
      op: smaller ? "Move to left side" : "Leave on right side",
      lines: smaller ? [line + 3, line + 4, line + 5] : [line + 3, line + 4],
      text: smaller
        ? `${value} is smaller than ${pivot}, so it ${target === j ? "stays at" : "is swapped to"} index ${target}.`
        : `${value} is not smaller than ${pivot}, so it stays on the right side.`,
      vars: { lo, hi, pivot, i, j },
      marks: {
        ...(smaller
          ? { [target]: "bad" as const, [j]: "bad" as const }
          : { [j]: "compare" as const }),
        [hi]: "current",
      },
      pointers: { i, j },
      ranges,
      views: views(),
    });
  }
  if (i !== hi) t.swap(i, hi);
  t.step({
    op: "Place pivot",
    lines: [line + 6],
    text: `The pivot ${pivot} moves to index ${i}. Everything left of it is smaller and nothing right of it is.`,
    vars: { lo, hi, pivot, i },
    marks: { [i]: "current" },
    ranges,
    views: views(),
  });
  return i;
}
