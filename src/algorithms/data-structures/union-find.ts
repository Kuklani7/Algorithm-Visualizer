import { defineStructure, intArgument, type OperationContext } from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import { groupTone, type Tone, type View } from "@/types/view";

const LIMIT = 12;
interface DisjointSets {
  readonly parent: Map<number, number>;
  /** Rank or size, depending on the strategy. */
  readonly measure: Map<number, number>;
  readonly strategy: string;
  readonly compress: boolean;
}
export function representative(s: Pick<DisjointSets, "parent">, x: number): number {
  let node = x;
  for (let p = s.parent.get(node); p !== undefined && p !== node; p = s.parent.get(node)) node = p;
  return node;
}

function views(s: DisjointSets, marks: Readonly<Record<number, Tone>> = {}): View[] {
  const items = [...s.parent.keys()].sort((a, b) => a - b);
  const roots = items.filter((x) => s.parent.get(x) === x);
  const measure = s.strategy === "size" ? "Size" : "Rank";
  return [
    {
      kind: "tree",
      title: "Forest",
      slot: "stage",
      pointsUp: true,
      roots: roots.map(String),
      nodes: items.map((x) => ({
        id: String(x),
        label: String(x),
        tone: marks[x] ?? groupTone(roots.indexOf(representative(s, x))),
        children: items.filter((y) => y !== x && s.parent.get(y) === x).map(String),
      })),
    },
    {
      kind: "table",
      title: "Arrays",
      corner: "Element",
      columns: items.map(String),
      rows: [
        {
          label: "Parent",
          cells: items.map((x) => ({
            value: String(s.parent.get(x)),
            ...(marks[x] && { tone: marks[x] }),
          })),
        },
        ...(s.strategy === "none"
          ? []
          : [
              {
                label: `${measure} (roots)`,
                cells: items.map((x) => ({
                  value: roots.includes(x) ? String(s.measure.get(x)) : "–",
                })),
              },
            ]),
        {
          label: "Representative",
          cells: items.map((x) => ({ value: String(representative(s, x)) })),
        },
      ],
    },
  ];
}
function reporter(s: DisjointSets, context: OperationContext) {
  return (details: Omit<StepInput, "views">, marks?: Readonly<Record<number, Tone>>) =>
    context.step(() => ({
      ...details,
      counters: {
        elements: s.parent.size,
        components: [...s.parent].filter(([x, p]) => x === p).length,
      },
      views: views(s, marks),
    }));
}

function find(s: DisjointSets, x: number, step: ReturnType<typeof reporter>): number {
  const path: number[] = [];
  const marks = (): Record<number, Tone> =>
    Object.fromEntries(path.map((p) => [p, "compare" as const]));
  let node = x;
  for (let p = s.parent.get(node) ?? node; p !== node; p = s.parent.get(node) ?? node) {
    path.push(node);
    step(
      {
        op: "Follow parent",
        lines: [4, 5],
        text: `The parent of ${node} is ${p}, so ${node} is not a root.`,
        vars: { x, node },
      },
      { ...marks(), [p]: "current" },
    );
    node = p;
  }
  step(
    {
      op: "Root found",
      lines: [6],
      text: `${node} is its own parent, so it is the representative of ${x}${node === x ? "" : `. The direct parent of ${x} is ${s.parent.get(x)}`}.`,
      vars: { x, root: node },
    },
    { ...marks(), [node]: "done" },
  );
  if (s.compress) {
    for (const p of path) {
      if (s.parent.get(p) === node) continue;
      const old = s.parent.get(p);
      s.parent.set(p, node);
      step(
        {
          op: "Compress path",
          lines: [7],
          text: `The parent of ${p} changes from ${old} to the root ${node}. The next Find from here takes a single step.`,
          vars: { x, root: node },
        },
        { [p]: "current", [node]: "done" },
      );
    }
  }
  return node;
}
const missing = (s: DisjointSets, x: number) => !s.parent.has(x);
const ELEMENT = (label: string, initial: number) => intArgument(label, initial, 0, 99);

export const unionFind = defineStructure({
  pseudocode: [
    "MAKE-SET(x)",
    "  parent[x] ← x; rank[x] ← 0 (or size[x] ← 1)",
    "FIND(x)",
    "  r ← x",
    "  while parent[r] ≠ r: r ← parent[r]",
    "  r is the representative",
    "  compression: point every node on the path to r",
    "UNION(x, y)",
    "  a ← FIND(x); b ← FIND(y)",
    "  if a = b: already in the same set",
    "  attach the root with the smaller rank or size",
    "    to the other root, and update it",
  ],
  legend: [
    ["g0", "One color per set"],
    ["compare", "On the path"],
    ["current", "Current"],
    ["done", "Representative"],
  ],
  facts: [
    [
      "Parent or representative",
      "The parent is the next node on the way up. The representative is the root at the end of it, and it is what identifies the set.",
    ],
    [
      "Cost",
      "With compression and union by rank or size, m operations on n elements take O(m · α(n)). The inverse Ackermann function α(n) is below 5 for any input that fits in a computer.",
    ],
    ["Rank", "An upper bound on the height. Compression can make the real height smaller."],
  ],
  fields: {
    strategy: {
      type: "select",
      label: "Union strategy",
      default: "rank",
      options: [
        { value: "rank", label: "By rank" },
        { value: "size", label: "By size" },
        { value: "none", label: "None (first root under second)" },
      ],
    },
    compress: {
      type: "toggle",
      label: "Path compression",
      default: true,
      help: "Changing an option replays the whole log with it.",
    },
  },
  example:
    "make 0; make 1; make 2; make 3; make 4; make 5; make 6; make 7; union 0 1; union 2 3; union 1 3; union 4 5; union 6 7; union 5 7; union 3 7",
  create: ({ strategy, compress }): DisjointSets => ({
    parent: new Map(),
    measure: new Map(),
    strategy,
    compress,
  }),
  views: (s) => views(s),
  operations: [
    {
      id: "make",
      label: "Make set",
      args: [ELEMENT("Element", 8)],
      run(s, context) {
        const step = reporter(s, context);
        const x = context.int(0);
        if (!missing(s, x))
          return step(
            {
              op: "Exists",
              lines: [1],
              text: `${x} already belongs to a set.`,
              result: "Nothing changed",
            },
            { [x]: "current" },
          );
        if (s.parent.size >= LIMIT)
          return step({
            op: "Limit",
            lines: [1],
            text: `This view shows at most ${LIMIT} elements.`,
            result: "Nothing changed",
          });
        s.parent.set(x, x);
        s.measure.set(x, s.strategy === "size" ? 1 : 0);
        step(
          {
            op: "Make set",
            lines: [1, 2],
            text: `${x} becomes a set of its own. A root is its own parent.`,
            vars: { x },
            result: `Created {${x}}`,
          },
          { [x]: "done" },
        );
      },
    },
    {
      id: "find",
      label: "Find",
      args: [ELEMENT("Element", 4)],
      run(s, context) {
        const step = reporter(s, context);
        const x = context.int(0);
        if (missing(s, x))
          return step({
            op: "Unknown element",
            lines: [3],
            text: `${x} is not in any set yet. Use Make set first.`,
            result: "Nothing changed",
          });
        const root = find(s, x, step);
        step(
          {
            op: "Finished",
            lines: [6],
            text: "Two elements are in the same set exactly when they have the same representative.",
            vars: { x },
            result: `The representative of ${x} is ${root}`,
          },
          { [x]: "current", [root]: "done" },
        );
      },
    },
    {
      id: "union",
      label: "Union",
      args: [ELEMENT("First", 0), ELEMENT("Second", 8)],
      run(s, context) {
        const step = reporter(s, context);
        const [x, y] = [context.int(0), context.int(1)];
        const unknown = [x, y].find((v) => missing(s, v));
        if (unknown !== undefined)
          return step({
            op: "Unknown element",
            lines: [8],
            text: `${unknown} is not in any set yet. Use Make set first.`,
            result: "Nothing changed",
          });
        const a = find(s, x, step);
        const b = find(s, y, step);
        if (a === b)
          return step(
            {
              op: "Same set",
              lines: [9, 10],
              text: `${x} and ${y} have the same representative ${a}, so they are already together.`,
              vars: { x, y },
              result: "Nothing to merge",
            },
            { [a]: "done" },
          );
        const [ma, mb] = [s.measure.get(a) ?? 0, s.measure.get(b) ?? 0];
        const [child, root] = s.strategy === "none" ? [a, b] : ma < mb ? [a, b] : [b, a];
        s.parent.set(child, root);
        if (s.strategy === "size") s.measure.set(root, ma + mb);
        else if (ma === mb) s.measure.set(root, ma + 1);
        const reason =
          s.strategy === "none"
            ? `Without a strategy, the first root always goes under the second, which can build tall trees.`
            : ma === mb
              ? `Both roots have ${s.strategy} ${ma}, so either could win.`
              : `${child} has the smaller ${s.strategy}, ${Math.min(ma, mb)} against ${Math.max(ma, mb)}, so the tree stays shallow.`;
        step(
          {
            op: "Merge",
            lines: [11, 12],
            text: `${child} is attached to ${root}. ${reason}`,
            vars: { x, y },
            result: `Merged the sets of ${x} and ${y}`,
          },
          { [child]: "current", [root]: "done" },
        );
      },
    },
  ],
});
