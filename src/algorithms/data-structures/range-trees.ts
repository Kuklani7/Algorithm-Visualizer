import { arrayField } from "@/algorithms/shared/array-trace";
import { defineStructure, intArgument, type OperationContext } from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import type { ArrayView, TableView, Tone, TreeNode, TreeView } from "@/types/view";

const LIMIT = 12;
const values = arrayField([5, 3, 8, 6, 2, 7, 4, 1], {
  label: "Initial values",
  minLength: 1,
  maxLength: LIMIT,
  help: `1 to ${LIMIT} values. The operations are applied to them again after every change.`,
});

const COMBINE = {
  sum: { name: "sum", neutral: 0, apply: (a: number, b: number) => a + b },
  min: { name: "minimum", neutral: Infinity, apply: (a: number, b: number) => Math.min(a, b) },
  max: { name: "maximum", neutral: -Infinity, apply: (a: number, b: number) => Math.max(a, b) },
} as const;
type Kind = keyof typeof COMBINE;
const show = (n: number) => (n === Infinity ? "∞" : n === -Infinity ? "−∞" : String(n));

interface SegmentState {
  readonly kind: Kind;
  readonly a: number[];
  /** Node 1 is the root, and node v has the children 2v and 2v + 1. */
  readonly tree: number[];
}
type Marks = Readonly<Record<number, Tone>>;

function segmentViews(s: SegmentState, nodes: Marks = {}, cells: Marks = {}) {
  const list: TreeNode[] = [];
  const walk = (v: number, lo: number, hi: number) => {
    const mid = Math.floor((lo + hi) / 2);
    list.push({
      id: String(v),
      label: show(s.tree[v] ?? 0),
      note: lo === hi ? `[${lo}]` : `[${lo}..${hi}]`,
      tone: nodes[v] ?? "idle",
      children: lo === hi ? [] : [String(2 * v), String(2 * v + 1)],
    });
    if (lo === hi) return;
    walk(2 * v, lo, mid);
    walk(2 * v + 1, mid + 1, hi);
  };
  walk(1, 0, s.a.length - 1);
  const tree: TreeView = {
    kind: "tree",
    title: `Segment tree (${COMBINE[s.kind].name}, range)`,
    slot: "stage",
    roots: ["1"],
    nodes: list,
  };
  const array: ArrayView = {
    kind: "array",
    title: "Array",
    cells: s.a.map((value, i) => ({ value, tone: cells[i] ?? "idle" })),
  };
  return [tree, array];
}

const rangeProblem = (n: number, l: number, r: number) =>
  l > r
    ? `The left end ${l} is larger than the right end ${r}.`
    : r >= n
      ? `Index ${r} does not exist. Valid indices are 0 to ${n - 1}.`
      : null;

export const segmentTree = defineStructure({
  pseudocode: [
    "BUILD(v, lo, hi)",
    "  a leaf stores A[lo]; any other node combines its children",
    "QUERY(v, lo, hi, l, r)",
    "  if [lo, hi] and [l, r] do not overlap: return the neutral value",
    "  if [lo, hi] lies inside [l, r]: return tree[v]",
    "  return QUERY(left child) combined with QUERY(right child)",
    "UPDATE(v, lo, hi, i, x)",
    "  if lo = hi: tree[v] ← x; return",
    "  UPDATE the child that contains i",
    "  tree[v] ← left child combined with right child",
  ],
  legend: [
    ["idle", "Node"],
    ["compare", "Being visited"],
    ["done", "Used as a whole, or updated"],
    ["off", "Outside the range"],
  ],
  facts: [
    ["Node", "The number is the combined value of the range written below it."],
    ["Cost", "A query uses at most about two nodes per level, an update one. Both take O(log n)."],
    [
      "Neutral value",
      "0 for sums, ∞ for minima and −∞ for maxima. Combining with it changes nothing.",
    ],
  ],
  fields: {
    values,
    kind: {
      type: "select",
      label: "Combine by",
      default: "sum",
      options: [
        { value: "sum", label: "Sum" },
        { value: "min", label: "Minimum" },
        { value: "max", label: "Maximum" },
      ],
    },
  },
  example: "update 2 9; query 2 6",
  create(input): SegmentState {
    const kind: Kind = input.kind === "min" || input.kind === "max" ? input.kind : "sum";
    const s: SegmentState = { kind, a: [...input.values], tree: [] };
    const build = (v: number, lo: number, hi: number): number => {
      const mid = Math.floor((lo + hi) / 2);
      const value =
        lo === hi
          ? (s.a[lo] ?? 0)
          : COMBINE[kind].apply(build(2 * v, lo, mid), build(2 * v + 1, mid + 1, hi));
      s.tree[v] = value;
      return value;
    };
    build(1, 0, s.a.length - 1);
    return s;
  },
  views: (s) => segmentViews(s),
  operations: [
    {
      id: "query",
      label: "Query range",
      args: [intArgument("From", 2, 0, LIMIT - 1), intArgument("To", 6, 0, LIMIT - 1)],
      run(s, { int, step }) {
        const [l, r] = [int(0), int(1)];
        const { apply, neutral, name } = COMBINE[s.kind];
        const problem = rangeProblem(s.a.length, l, r);
        if (problem)
          return step(() => ({
            op: "Invalid range",
            lines: [3],
            text: problem,
            result: "No answer",
            views: segmentViews(s),
          }));
        const marks: Record<number, Tone> = {};
        const used: number[] = [];
        let visited = 0;
        const cells = Object.fromEntries(
          Array.from({ length: r - l + 1 }, (_, i) => [l + i, "path" as const]),
        );
        const report = (details: Omit<StepInput, "views" | "vars" | "counters">) =>
          step(() => ({
            ...details,
            vars: { l, r, "parts so far": used.map(show).join(" ") || "–" },
            counters: { "nodes visited": visited },
            views: segmentViews(s, marks, cells),
          }));
        const query = (v: number, lo: number, hi: number): number => {
          visited++;
          const range = lo === hi ? `[${lo}]` : `[${lo}..${hi}]`;
          const value = s.tree[v] ?? neutral;
          if (r < lo || hi < l) {
            marks[v] = "off";
            report({
              op: "Outside",
              lines: [4],
              text: `${range} has nothing in common with [${l}..${r}], so it contributes ${show(neutral)}.`,
            });
            return neutral;
          }
          if (l <= lo && hi <= r) {
            marks[v] = "done";
            used.push(value);
            report({
              op: "Inside",
              lines: [5],
              text: `${range} lies completely inside [${l}..${r}]. Its stored ${name} ${show(value)} is used without going deeper.`,
            });
            return value;
          }
          marks[v] = "compare";
          report({
            op: "Split",
            lines: [6],
            text: `${range} overlaps [${l}..${r}] only in part, so both children are asked.`,
          });
          const mid = Math.floor((lo + hi) / 2);
          return apply(query(2 * v, lo, mid), query(2 * v + 1, mid + 1, hi));
        };
        const answer = query(1, 0, s.a.length - 1);
        report({
          op: "Finished",
          lines: [6],
          text: `The range was put together from ${used.length} ${used.length === 1 ? "node" : "nodes"}.`,
          formula:
            s.kind === "sum"
              ? `${used.map(show).join(" + ")} = ${show(answer)}`
              : `${s.kind}(${used.map(show).join(", ")}) = ${show(answer)}`,
          result: `The ${name} of [${l}..${r}] is ${show(answer)}`,
        });
      },
    },
    {
      id: "update",
      label: "Set value",
      args: [intArgument("Index", 2, 0, LIMIT - 1), intArgument("Value", 9, -99, 99)],
      run(s, { int, step }) {
        const [i, x] = [int(0), int(1)];
        const { apply } = COMBINE[s.kind];
        const before = s.a[i];
        if (before === undefined)
          return step(() => ({
            op: "Out of range",
            lines: [7],
            text: `Index ${i} does not exist. Valid indices are 0 to ${s.a.length - 1}.`,
            result: "Nothing changed",
            views: segmentViews(s),
          }));
        const marks: Record<number, Tone> = {};
        const report = (details: Omit<StepInput, "views" | "vars">) =>
          step(() => ({
            ...details,
            vars: { i, x },
            views: segmentViews(s, marks, { [i]: "current" }),
          }));
        const update = (v: number, lo: number, hi: number) => {
          if (lo === hi) {
            s.a[i] = x;
            s.tree[v] = x;
            marks[v] = "done";
            report({
              op: "Update leaf",
              lines: [8],
              text: `The leaf for index ${i} changes from ${before} to ${x}.`,
            });
            return;
          }
          const mid = Math.floor((lo + hi) / 2);
          marks[v] = "compare";
          report({
            op: "Go down",
            lines: [9],
            text: `Index ${i} is in the ${i <= mid ? "left" : "right"} half of [${lo}..${hi}].`,
          });
          if (i <= mid) update(2 * v, lo, mid);
          else update(2 * v + 1, mid + 1, hi);
          const [a, b] = [s.tree[2 * v] ?? 0, s.tree[2 * v + 1] ?? 0];
          const value = apply(a, b);
          s.tree[v] = value;
          marks[v] = "done";
          report({
            op: "Recombine",
            lines: [10],
            text: `On the way back, [${lo}..${hi}] is computed again from its children.`,
            formula:
              s.kind === "sum" ? `${a} + ${b} = ${value}` : `${s.kind}(${a}, ${b}) = ${value}`,
          });
        };
        update(1, 0, s.a.length - 1);
        report({
          op: "Finished",
          lines: [10],
          text: "Only the nodes on one path from the root to a leaf were changed.",
          result: `A[${i}] is now ${x}`,
        });
      },
    },
  ],
});

interface FenwickState {
  readonly a: number[];
  /** 1-based. `tree[0]` is unused. */
  readonly tree: number[];
}
const lowbit = (i: number) => i & -i;
const binary = (i: number) => i.toString(2).padStart(4, "0");

function fenwickViews(s: FenwickState, marks: Marks = {}, cells: Marks = {}) {
  const indices = s.a.map((_, i) => i + 1);
  const table: TableView = {
    kind: "table",
    title: "Fenwick tree",
    slot: "stage",
    corner: "i",
    columns: indices.map(String),
    rows: [
      {
        label: "A[i]",
        cells: s.a.map((v, i) => ({ value: String(v), tone: cells[i + 1] ?? "idle" })),
      },
      {
        label: "tree[i]",
        cells: indices.map((i) => ({
          value: String(s.tree[i] ?? 0),
          tone: marks[i] ?? "idle",
          note: `tree[${i}] = A[${i - lowbit(i) + 1}] + … + A[${i}] = ${s.tree[i] ?? 0}`,
        })),
      },
      {
        label: "covers",
        cells: indices.map((i) => ({
          value: lowbit(i) === 1 ? String(i) : `${i - lowbit(i) + 1}–${i}`,
          tone: marks[i] ?? "off",
        })),
      },
      { label: "binary", cells: indices.map((i) => ({ value: binary(i), tone: "off" as const })) },
    ],
  };
  const children = new Map<number, number[]>();
  for (const i of indices) {
    const parent = i + lowbit(i);
    if (parent <= s.a.length) children.set(parent, [...(children.get(parent) ?? []), i]);
  }
  const tree: TreeView = {
    kind: "tree",
    title: "Update links, i → i + lowbit(i)",
    pointsUp: true,
    roots: indices.filter((i) => i + lowbit(i) > s.a.length).map(String),
    nodes: indices.map((i) => ({
      id: String(i),
      label: String(i),
      tone: marks[i] ?? "idle",
      children: (children.get(i) ?? []).map(String),
    })),
  };
  return [table, tree];
}

/** Adds up tree[i], tree[i − lowbit(i)], … and reports each part. */
function prefixSum(s: FenwickState, end: number, name: string, { step }: OperationContext): number {
  const marks: Record<number, Tone> = {};
  const parts: number[] = [];
  let sum = 0;
  for (let i = end; i > 0; i -= lowbit(i)) {
    const at = i;
    const part = s.tree[i] ?? 0;
    sum += part;
    parts.push(part);
    marks[i] = "done";
    const total = sum;
    step(() => ({
      op: "Add part",
      lines: [6, 7, 8],
      text: `tree[${at}] covers ${lowbit(at) === 1 ? `index ${at}` : `indices ${at - lowbit(at) + 1} to ${at}`}. Removing the lowest 1 bit of ${binary(at)} leads to ${at - lowbit(at)}${at === lowbit(at) ? ", the end" : ""}.`,
      formula: `${name} = ${parts.join(" + ")} = ${total}`,
      vars: { i: at, "lowbit(i)": lowbit(at), sum: total },
      views: fenwickViews(s, marks),
    }));
  }
  return sum;
}

export const fenwickTree = defineStructure({
  pseudocode: [
    "ADD(i, delta)",
    "  A[i] ← A[i] + delta",
    "  while i ≤ n",
    "    tree[i] ← tree[i] + delta; i ← i + lowbit(i)",
    "PREFIX-SUM(i)",
    "  sum ← 0",
    "  while i > 0",
    "    sum ← sum + tree[i]; i ← i − lowbit(i)",
    "  return sum",
    "RANGE-SUM(l, r)",
    "  return PREFIX-SUM(r) − PREFIX-SUM(l − 1)",
  ],
  legend: [
    ["idle", "Stored"],
    ["done", "Used or updated"],
  ],
  facts: [
    [
      "lowbit(i)",
      "The lowest 1 bit of i, for example lowbit(6) = 2. tree[i] covers the last lowbit(i) values up to i.",
    ],
    ["Indices", "They start at 1, because index 0 has no 1 bit."],
  ],
  fields: { values },
  example: "add 3 4; prefix 7",
  create(input): FenwickState {
    const s: FenwickState = { a: [...input.values], tree: [0, ...input.values] };
    for (let i = 1; i <= s.a.length; i++) {
      const parent = i + lowbit(i);
      if (parent <= s.a.length) s.tree[parent] = (s.tree[parent] ?? 0) + (s.tree[i] ?? 0);
    }
    return s;
  },
  views: (s) => fenwickViews(s),
  operations: [
    {
      id: "prefix",
      label: "Prefix sum",
      args: [intArgument("Up to index", 7, 1, LIMIT)],
      run(s, context) {
        const end = context.int(0);
        if (end > s.a.length) return outOfRange(s, end, 5, context);
        const sum = prefixSum(s, end, "sum", context);
        context.step(() => ({
          op: "Finished",
          lines: [9],
          text: `The ranges fit together without gaps, one for each 1 bit of ${binary(end)}.`,
          result: `A[1] + … + A[${end}] = ${sum}`,
          views: fenwickViews(s),
        }));
      },
    },
    {
      id: "range",
      label: "Range sum",
      args: [intArgument("From", 3, 1, LIMIT), intArgument("To", 6, 1, LIMIT)],
      run(s, context) {
        const [l, r] = [context.int(0), context.int(1)];
        if (r > s.a.length) return outOfRange(s, r, 10, context);
        if (l > r)
          return context.step(() => ({
            op: "Invalid range",
            lines: [10],
            text: `The left end ${l} is larger than the right end ${r}.`,
            result: "No answer",
            views: fenwickViews(s),
          }));
        const high = prefixSum(s, r, `prefix(${r})`, context);
        const low = prefixSum(s, l - 1, `prefix(${l - 1})`, context);
        context.step(() => ({
          op: "Subtract",
          lines: [10, 11],
          text: `Everything before index ${l} was counted in both prefix sums, so it cancels out.`,
          formula: `${high} − ${low} = ${high - low}`,
          result: `The sum of [${l}..${r}] is ${high - low}`,
          views: fenwickViews(s),
        }));
      },
    },
    {
      id: "add",
      label: "Add to value",
      args: [intArgument("Index", 3, 1, LIMIT), intArgument("Delta", 4, -99, 99)],
      run(s, context) {
        const [index, delta] = [context.int(0), context.int(1)];
        if (index > s.a.length) return outOfRange(s, index, 1, context);
        s.a[index - 1] = (s.a[index - 1] ?? 0) + delta;
        const marks: Record<number, Tone> = {};
        for (let i = index; i <= s.a.length; i += lowbit(i)) {
          const at = i;
          const before = s.tree[i] ?? 0;
          s.tree[i] = before + delta;
          marks[i] = "done";
          context.step(() => ({
            op: "Update part",
            lines: at === index ? [1, 2, 3, 4] : [3, 4],
            text: `tree[${at}] includes index ${index}, so it changes too. Next is ${at + lowbit(at)}${at + lowbit(at) > s.a.length ? ", which is past the end" : ""}.`,
            formula: `${before} + ${delta} = ${before + delta}`,
            vars: { i: at, "lowbit(i)": lowbit(at), delta },
            views: fenwickViews(s, marks, { [index]: "current" }),
          }));
        }
        context.step(() => ({
          op: "Finished",
          lines: [3],
          text: "Every part that contains the changed value is up to date.",
          result: `A[${index}] is now ${s.a[index - 1]}`,
          views: fenwickViews(s, {}, { [index]: "done" }),
        }));
      },
    },
  ],
});

function outOfRange(s: FenwickState, i: number, line: number, { step }: OperationContext) {
  step(() => ({
    op: "Out of range",
    lines: [line],
    text: `Index ${i} does not exist. Valid indices are 1 to ${s.a.length}.`,
    result: "Nothing changed",
    views: fenwickViews(s),
  }));
}
