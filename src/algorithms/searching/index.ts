import { arrayField } from "@/algorithms/shared/array-trace";
import { defineAlgorithm } from "@/engine/execute";
import type { Recorder } from "@/engine/recorder";
import type { Issue } from "@/types/algorithm";
import type { IntField } from "@/types/input";
import type { StepInput } from "@/types/step";
import type { Tone } from "@/types/view";

const targetField = (value: number): IntField => ({
  type: "int",
  label: "Target",
  default: value,
  min: -999,
  max: 999,
  pickFrom: "values",
});
const sortedArray = arrayField([2, 5, 8, 12, 16, 16, 16, 23, 38, 56, 72, 91], {
  min: -999,
  max: 999,
  maxLength: 32,
  sorted: true,
  help: "Up to 32 values in ascending order.",
});
const legend: readonly (readonly [Tone, string])[] = [
  ["idle", "Still possible"],
  ["current", "Being checked"],
  ["off", "Eliminated"],
  ["done", "Answer"],
];

function sortedIssue({ values }: { values: readonly number[] }): Issue | null {
  const at = values.findIndex((v, i) => i > 0 && v < (values[i - 1] ?? v));
  if (at === -1) return null;
  return {
    message: `This search needs a sorted array, but ${values[at]} at index ${at} comes after the larger value ${values[at - 1]}. Without order, ruling out one side of a value is not safe.`,
    suggestions: ["linear-search"],
    fixes: [{ label: "Sort the array", patch: { values: [...values].sort((a, b) => a - b) } }],
  };
}

/** Array view for searches: everything outside `live` is eliminated. */
class SearchTrace {
  comparisons = 0;
  constructor(
    readonly values: readonly number[],
    readonly target: number,
    readonly recorder: Recorder,
  ) {}

  step(
    details: Omit<StepInput, "views" | "counters">,
    live: (i: number) => boolean,
    marks: Readonly<Record<number, Tone>> = {},
    pointers: Readonly<Record<string, number>> = {},
  ) {
    this.recorder.step(() => ({
      ...details,
      vars: { target: this.target, ...pointers, ...details.vars },
      counters: { comparisons: this.comparisons },
      views: [
        {
          kind: "array",
          title: "Array",
          slot: "stage",
          bars: true,
          cells: this.values.map((value, i) => ({
            value,
            tone: marks[i] ?? (live(i) ? "idle" : "off"),
          })),
          pointers: Object.entries(pointers).map(([name, index]) => ({ name, index })),
        },
      ],
    }));
  }
}

export const linearSearch = defineAlgorithm({
  pseudocode: [
    "LINEAR-SEARCH(A, target)",
    "  for i ← 0 to n − 1",
    "    if A[i] = target",
    "      return i",
    "  return not found",
  ],
  legend,
  fields: {
    values: arrayField([23, 5, 72, 16, 38, 2, 91, 12, 56, 8], {
      min: -999,
      max: 999,
      maxLength: 32,
    }),
    target: targetField(38),
  },
  run({ values, target }, recorder) {
    const t = new SearchTrace(values, target, recorder);
    t.step(
      { op: "Initialize", lines: [1], text: `Look for ${target}, starting at the left end.` },
      () => true,
    );
    for (const [i, value] of values.entries()) {
      t.comparisons++;
      const found = value === target;
      t.step(
        {
          op: "Check",
          lines: [2, 3],
          text: found
            ? `A[${i}] is ${value}: this is the target.`
            : `A[${i}] is ${value}, not ${target}.`,
        },
        (k) => k >= i,
        { [i]: "current" },
        { i },
      );
      if (found) {
        t.step(
          {
            op: "Finished",
            lines: [4],
            text: "The search stops at the first match.",
            result: `Found at index ${i}`,
          },
          (k) => k >= i,
          { [i]: "done" },
        );
        return i;
      }
    }
    t.step(
      { op: "Finished", lines: [5], text: "Every element was checked.", result: "Not found" },
      () => false,
    );
    return -1;
  },
});

export const binarySearch = defineAlgorithm({
  pseudocode: [
    "BINARY-SEARCH(A, target)",
    "  left ← 0; right ← n − 1",
    "  while left ≤ right",
    "    mid ← ⌊(left + right) / 2⌋",
    "    if A[mid] = target: return mid",
    "    if A[mid] < target: left ← mid + 1",
    "    else: right ← mid − 1",
    "  return not found",
  ],
  legend,
  facts: [["Finds", "any index that holds the target. With duplicates, it may not be the first."]],
  fields: { values: sortedArray, target: targetField(23) },
  check: sortedIssue,
  run({ values, target }, recorder) {
    const t = new SearchTrace(values, target, recorder);
    let left = 0;
    let right = values.length - 1;
    const live = (i: number) => i >= left && i <= right;
    t.step(
      { op: "Initialize", lines: [1, 2], text: "The target could be anywhere in the array." },
      live,
      {},
      values.length > 0 ? { left, right } : {},
    );
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const value = values[mid] ?? 0;
      t.comparisons++;
      t.step(
        {
          op: "Check middle",
          lines: [3, 4, 5],
          text: `The middle of the range is index ${mid}, which holds ${value}.`,
          formula: `⌊(${left} + ${right}) / 2⌋ = ${mid}`,
        },
        live,
        { [mid]: "current" },
        { left, mid, right },
      );
      if (value === target) {
        t.step(
          {
            op: "Finished",
            lines: [5],
            text: `${value} is the target. Other copies may exist on either side; binary search does not care which one it finds.`,
            result: `Found at index ${mid}`,
          },
          live,
          { [mid]: "done" },
        );
        return mid;
      }
      if (value < target) left = mid + 1;
      else right = mid - 1;
      t.step(
        {
          op: value < target ? "Drop left half" : "Drop right half",
          lines: [value < target ? 6 : 7],
          text:
            value < target
              ? `${value} is less than ${target}, so nothing up to index ${mid} can match.`
              : `${value} is greater than ${target}, so nothing from index ${mid} on can match.`,
        },
        live,
        {},
        left <= right ? { left, right } : {},
      );
    }
    t.step(
      {
        op: "Finished",
        lines: [8],
        text: "The range is empty, so the target is not in the array.",
        result: "Not found",
      },
      () => false,
    );
    return -1;
  },
});

/** Lower and upper bound differ only in how they treat values equal to the target. */
function boundSearch(kind: "lower" | "upper") {
  const isLower = kind === "lower";
  const sign = isLower ? "<" : "≤";
  const wanted = isLower ? "≥" : ">";
  return defineAlgorithm({
    pseudocode: [
      `${isLower ? "LOWER" : "UPPER"}-BOUND(A, target)`,
      "  left ← 0; right ← n",
      "  while left < right",
      "    mid ← ⌊(left + right) / 2⌋",
      `    if A[mid] ${sign} target: left ← mid + 1`,
      "    else: right ← mid",
      "  return left",
    ],
    legend: [...legend.slice(0, 3), ["done", `Known to be ${wanted} target, answer`]],
    facts: [
      ["Finds", `the first index whose value is ${wanted} the target, or n if there is none.`],
      [
        "Invariant",
        `Everything before left is ${sign} target. Everything from right on is ${wanted} target.`,
      ],
    ],
    fields: { values: sortedArray, target: targetField(16) },
    check: sortedIssue,
    run({ values, target }, recorder) {
      const t = new SearchTrace(values, target, recorder);
      const n = values.length;
      let left = 0;
      let right = n;
      const live = (i: number) => i >= left && i < right;
      const known = (): Record<number, Tone> =>
        Object.fromEntries(Array.from({ length: n - right }, (_, i) => [right + i, "done"]));
      t.step(
        {
          op: "Initialize",
          lines: [1, 2],
          text: `The answer is between 0 and ${n}. Index ${n} means that no value is ${wanted} ${target}.`,
        },
        live,
        {},
        { left, right },
      );
      while (left < right) {
        const mid = Math.floor((left + right) / 2);
        const value = values[mid] ?? 0;
        t.comparisons++;
        t.step(
          {
            op: "Check middle",
            lines: [3, 4],
            text: `Index ${mid} holds ${value}.`,
            formula: `⌊(${left} + ${right}) / 2⌋ = ${mid}`,
          },
          live,
          { ...known(), [mid]: "current" },
          { left, mid, right },
        );
        const goRight = isLower ? value < target : value <= target;
        if (goRight) left = mid + 1;
        else right = mid;
        const equal =
          value === target
            ? isLower
              ? " Equal values count, but an earlier one may exist."
              : " Equal values do not count."
            : "";
        t.step(
          {
            op: goRight ? "Drop left part" : "Keep as candidate",
            lines: [goRight ? 5 : 6],
            text: goRight
              ? `${value} ${sign} ${target}, so the answer is after index ${mid}.${equal}`
              : `${value} ${wanted} ${target}, so index ${mid} is a candidate and the answer is not after it.${equal}`,
          },
          live,
          known(),
          { left, right },
        );
      }
      t.step(
        {
          op: "Finished",
          lines: [7],
          text:
            left === n
              ? `No value is ${wanted} ${target}, so the answer is ${n}, one past the end.`
              : `Index ${left} holds ${values[left]}, the first value ${wanted} ${target}.`,
          result: `${isLower ? "Lower" : "Upper"} bound: ${left}`,
        },
        () => false,
        left < n ? { [left]: "done" } : {},
        { answer: left },
      );
      return left;
    },
  });
}
export const lowerBound = boundSearch("lower");
export const upperBound = boundSearch("upper");

export const jumpSearch = defineAlgorithm({
  pseudocode: [
    "JUMP-SEARCH(A, target)",
    "  size ← ⌊√n⌋; start ← 0",
    "  while the block at start ends before n and",
    "      its last value < target",
    "    start ← start + size",
    "  for i ← start to the end of the block",
    "    if A[i] = target: return i",
    "    if A[i] > target: return not found",
    "  return not found",
  ],
  legend,
  fields: { values: sortedArray, target: targetField(56) },
  check: sortedIssue,
  run({ values, target }, recorder) {
    const t = new SearchTrace(values, target, recorder);
    const n = values.length;
    const size = Math.max(1, Math.floor(Math.sqrt(n)));
    let start = 0;
    t.step(
      {
        op: "Initialize",
        lines: [1, 2],
        text: `With ${n} values, blocks of ${size} balance the number of jumps against the final scan.`,
        vars: { size },
      },
      () => true,
    );
    const blockEnd = () => Math.min(start + size, n) - 1;
    while (start < n) {
      const last = blockEnd();
      const value = values[last] ?? 0;
      t.comparisons++;
      const jump = value < target;
      t.step(
        {
          op: jump ? "Jump" : "Stop jumping",
          lines: jump ? [3, 4, 5] : [3, 4],
          text: jump
            ? `The block ends with ${value}, which is less than ${target}, so the whole block is skipped.`
            : `The block ends with ${value}, which is not less than ${target}. If the target exists, it is in this block.`,
          vars: { size },
        },
        (i) => i >= start,
        { [last]: "current" },
        { start, last },
      );
      if (!jump) break;
      start += size;
    }
    const end = blockEnd();
    for (let i = start; i <= end && start < n; i++) {
      const value = values[i] ?? 0;
      t.comparisons++;
      const live = (k: number) => k >= i && k <= end;
      if (value === target) {
        t.step(
          {
            op: "Finished",
            lines: [6, 7],
            text: `A[${i}] is ${value}: this is the target.`,
            vars: { size },
            result: `Found at index ${i}`,
          },
          live,
          { [i]: "done" },
          { i },
        );
        return i;
      }
      t.step(
        {
          op: "Scan",
          lines: value > target ? [6, 8] : [6, 7],
          text:
            value > target
              ? `A[${i}] is ${value}, already past ${target}.`
              : `A[${i}] is ${value}, not ${target}.`,
          vars: { size },
        },
        live,
        { [i]: "current" },
        { i },
      );
      if (value > target) break;
    }
    t.step(
      {
        op: "Finished",
        lines: [9],
        text: "The only block that could hold the target does not contain it.",
        result: "Not found",
      },
      () => false,
    );
    return -1;
  },
});
