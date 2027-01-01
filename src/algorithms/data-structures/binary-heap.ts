import { heapTree } from "@/algorithms/shared/heap-view";
import {
  defineStructure,
  intArgument,
  wordArgument,
  type OperationContext,
} from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import type { Tone, View } from "@/types/view";

const LIMIT = 15;
interface HeapState {
  items: number[];
  readonly isMin: boolean;
}
type Marks = Readonly<Record<number, Tone>>;
const views = ({ items }: HeapState, marks: Marks = {}): View[] => [
  heapTree(items, items.length, (i) => marks[i] ?? "idle", "stage"),
  {
    kind: "array",
    title: "Array",
    slot: "stage",
    cells: items.map((value, i) => ({ value, tone: marks[i] ?? "idle" })),
  },
];
export const parseNumbers = (text: string) =>
  text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);

function reporter(s: HeapState, context: OperationContext) {
  return (details: Omit<StepInput, "views">, marks?: Marks) =>
    context.step(() => ({
      ...details,
      vars: { size: s.items.length, ...details.vars },
      views: views(s, marks),
    }));
}
const at = (s: HeapState, i: number) => s.items[i] ?? 0;
const before = (s: HeapState, a: number, b: number) => (s.isMin ? a < b : a > b);
function swap(s: HeapState, i: number, j: number) {
  const [a, b] = [at(s, i), at(s, j)];
  s.items[i] = b;
  s.items[j] = a;
}

function siftDown(s: HeapState, start: number, context: OperationContext) {
  const step = reporter(s, context);
  const word = s.isMin ? "smaller" : "larger";
  for (let i = start; 2 * i + 1 < s.items.length;) {
    const left = 2 * i + 1;
    const c =
      left + 1 < s.items.length && before(s, at(s, left + 1), at(s, left)) ? left + 1 : left;
    const [x, y] = [at(s, i), at(s, c)];
    const violated = before(s, y, x);
    step(
      {
        op: "Compare with child",
        lines: [15, 16, 17],
        text: violated
          ? `The ${word} child ${y} should be above ${x}.`
          : `${x} is in order with its children, so sifting stops.`,
        vars: { i, child: c },
      },
      { [i]: "current", [c]: "compare" },
    );
    if (!violated) return;
    swap(s, i, c);
    step(
      { op: "Swap", lines: [18], text: `${x} moves down to index ${c}.`, vars: { i: c } },
      { [i]: "bad", [c]: "current" },
    );
    i = c;
  }
}

export const binaryHeap = defineStructure({
  pseudocode: [
    "INSERT(H, x)",
    "  append x at the end; i ← its index",
    "  while i > 0 and x belongs above its parent",
    "    swap with the parent; i ← ⌊(i − 1) / 2⌋",
    "EXTRACT-ROOT(H)",
    "  root ← H[0]; move the last value to H[0]",
    "  SIFT-DOWN(H, 0); return root",
    "BUILD-HEAP(values)",
    "  H ← values",
    "  for i ← ⌊n / 2⌋ − 1 down to 0: SIFT-DOWN(H, i)",
    "HEAPIFY(H, i)",
    "  SIFT-DOWN(H, i)",
    "",
    "SIFT-DOWN(H, i)",
    "  while i has a child",
    "    c ← the child that belongs highest",
    "    if H[i] and H[c] are in order: stop",
    "    swap them; i ← c",
  ],
  legend: [
    ["idle", "Stored"],
    ["current", "Being moved"],
    ["compare", "Being compared"],
    ["bad", "Swapped"],
    ["done", "Result"],
  ],
  facts: [
    ["Positions", "The children of index i are at 2i + 1 and 2i + 2, its parent at ⌊(i − 1) / 2⌋."],
    ["Heap order", "Min-heap: no child is smaller than its parent. Max-heap: no child is larger."],
    ["Cost", "Insert and extract: O(log n). Build: O(n), because most nodes are near the bottom."],
  ],
  fields: {
    order: {
      type: "select",
      label: "Heap order",
      default: "min",
      options: [
        { value: "min", label: "Min-heap" },
        { value: "max", label: "Max-heap" },
      ],
      help: "Changing the order replays the whole log with the other order.",
    },
  },
  example: "build 9_4_7_1_8_2_6; insert 3",
  create: ({ order }): HeapState => ({ items: [], isMin: order === "min" }),
  views: (s) => views(s),
  operations: [
    {
      id: "insert",
      label: "Insert",
      args: [intArgument("Value", 0)],
      run(s, context) {
        const step = reporter(s, context);
        const x = context.int(0);
        if (s.items.length >= LIMIT)
          return step({
            op: "Limit",
            lines: [1],
            text: `This view shows at most ${LIMIT} values, so ${x} was not inserted.`,
            result: "Nothing changed",
          });
        s.items.push(x);
        let i = s.items.length - 1;
        step(
          {
            op: "Append",
            lines: [1, 2],
            text: `${x} goes to the next free position, index ${i}. The tree stays complete, but the order may be broken.`,
            vars: { i },
          },
          { [i]: "current" },
        );
        while (i > 0) {
          const parent = (i - 1) >> 1;
          const above = at(s, parent);
          const violated = before(s, x, above);
          step(
            {
              op: "Compare with parent",
              lines: [3],
              text: violated
                ? `${x} belongs above its parent ${above}.`
                : `${x} is in order with its parent ${above}.`,
              vars: { i, parent },
            },
            { [i]: "current", [parent]: "compare" },
          );
          if (!violated) break;
          swap(s, i, parent);
          step(
            {
              op: "Swap",
              lines: [4],
              text: `${x} moves up to index ${parent}.`,
              vars: { i: parent },
            },
            { [i]: "bad", [parent]: "current" },
          );
          i = parent;
        }
        step(
          {
            op: "Finished",
            lines: [3],
            text: "The heap order holds everywhere.",
            result: `Inserted ${x}`,
          },
          { [i]: "done" },
        );
      },
    },
    {
      id: "extract",
      label: "Extract root",
      args: [],
      run(s, context) {
        const step = reporter(s, context);
        const root = s.items[0];
        if (root === undefined)
          return step({
            op: "Empty",
            lines: [5],
            text: "The heap is empty, so there is nothing to extract.",
            result: "Nothing changed",
          });
        step(
          {
            op: "Read root",
            lines: [5, 6],
            text: `The root ${root} is the ${s.isMin ? "smallest" : "largest"} value.`,
          },
          { 0: "bad" },
        );
        const last = s.items.pop() ?? root;
        if (s.items.length > 0) {
          s.items[0] = last;
          step(
            {
              op: "Move last value",
              lines: [6],
              text: `The last value, ${last}, fills the root so that the tree stays complete.`,
            },
            { 0: "current" },
          );
          siftDown(s, 0, context);
        }
        step({
          op: "Finished",
          lines: [7],
          text: s.items.length > 0 ? "The heap order holds everywhere." : "The heap is now empty.",
          result: `Extracted ${root}`,
        });
      },
    },
    {
      id: "build",
      label: "Build heap",
      args: [wordArgument("Values", "5 3 8 1 9 2", 40)],
      run(s, context) {
        const step = reporter(s, context);
        const values = parseNumbers(context.text(0));
        if (values.length > LIMIT || values.some((v) => !Number.isInteger(v) || Math.abs(v) > 999))
          return step({
            op: "Invalid values",
            lines: [8],
            text: `Enter up to ${LIMIT} whole numbers between −999 and 999, separated by spaces.`,
            result: "Nothing changed",
          });
        s.items = values;
        step({
          op: "Load",
          lines: [8, 9],
          text: "The values are placed in the array as they are. Leaves are already heaps of size 1.",
        });
        for (let i = Math.floor(values.length / 2) - 1; i >= 0; i--) {
          step(
            {
              op: "Heapify",
              lines: [10],
              text: `Both subtrees of index ${i} are heaps, so sifting ${at(s, i)} down makes this subtree one too.`,
              vars: { i },
            },
            { [i]: "current" },
          );
          siftDown(s, i, context);
        }
        step({
          op: "Finished",
          lines: [10],
          text: "Every subtree is a heap, including the whole tree.",
          result: `Built a ${s.isMin ? "min" : "max"}-heap of ${values.length} values`,
        });
      },
    },
    {
      id: "heapify",
      label: "Heapify index",
      args: [intArgument("Index", 0, 0, LIMIT - 1)],
      run(s, context) {
        const step = reporter(s, context);
        const i = context.int(0);
        if (i >= s.items.length)
          return step({
            op: "Out of range",
            lines: [11],
            text: `Index ${i} does not exist.`,
            result: "Nothing changed",
          });
        step(
          {
            op: "Heapify",
            lines: [11, 12],
            text: `${at(s, i)} at index ${i} is sifted down as far as needed. In a valid heap this changes nothing.`,
            vars: { i },
          },
          { [i]: "current" },
        );
        siftDown(s, i, context);
        step({
          op: "Finished",
          lines: [12],
          text: `The subtree of index ${i} is a heap.`,
          result: `Heapified index ${i}`,
        });
      },
    },
  ],
});
