import { defineStructure, intArgument, type OperationContext } from "@/algorithms/shared/structure";
import type { ArrayView, LinkedView, Tone } from "@/types/view";

interface DoubleNode {
  readonly id: string;
  readonly value: number;
  next: DoubleNode | null;
  previous: DoubleNode | null;
}
interface DoubleList {
  head: DoubleNode | null;
  tail: DoubleNode | null;
  created: number;
}
const LIST_LIMIT = 12;

export function doubleNodes({ head }: DoubleList): DoubleNode[] {
  const nodes: DoubleNode[] = [];
  for (let node = head; node; node = node.next) nodes.push(node);
  return nodes;
}
function listView(
  s: DoubleList,
  marks: ReadonlyMap<DoubleNode, Tone> = new Map(),
  shown: readonly DoubleNode[] = doubleNodes(s),
  extra: Readonly<Record<string, DoubleNode | null>> = {},
): LinkedView {
  return {
    kind: "linked",
    title: "Doubly linked list",
    slot: "stage",
    nodes: shown.map((n) => ({
      id: n.id,
      label: String(n.value),
      tone: marks.get(n) ?? "idle",
      next: n.next?.id ?? null,
      previous: n.previous?.id ?? null,
    })),
    pointers: Object.entries({ head: s.head, tail: s.tail, ...extra }).map(([name, node]) => ({
      name,
      node: node?.id ?? null,
    })),
  };
}

/** Inserts between two neighbors, either of which may be missing at an end of the list. */
function insertBetween(
  s: DoubleList,
  before: DoubleNode | null,
  after: DoubleNode | null,
  x: number,
  lines: readonly number[],
  { step }: OperationContext,
) {
  const nodes = doubleNodes(s);
  if (nodes.length === LIST_LIMIT)
    return step(() => ({
      op: "Limit",
      lines,
      text: `This view shows at most ${LIST_LIMIT} nodes, so ${x} was not inserted.`,
      vars: { size: nodes.length },
      result: "Nothing changed",
      views: [listView(s)],
    }));
  const node: DoubleNode = { id: `n${s.created++}`, value: x, next: after, previous: before };
  const at = before ? nodes.indexOf(before) + 1 : 0;
  const shown = [...nodes.slice(0, at), node, ...nodes.slice(at)];
  step(() => ({
    op: "Create node",
    lines,
    text: `The new node ${x} points ${before ? `back to ${before.value}` : "back to nothing"} and ${after ? `forward to ${after.value}` : "forward to nothing"}.`,
    vars: { x, size: nodes.length },
    views: [listView(s, new Map([[node, "current"]]), shown)],
  }));
  if (before) before.next = node;
  else s.head = node;
  if (after) after.previous = node;
  else s.tail = node;
  step(() => ({
    op: "Link neighbors",
    lines,
    text: `${before ? `The next pointer of ${before.value}` : "The head"} and ${after ? `the previous pointer of ${after.value}` : "the tail"} now lead to ${x}. A fixed number of pointers changed, whatever the length of the list.`,
    vars: { x, size: nodes.length + 1 },
    result: `Inserted ${x} at index ${at}`,
    views: [listView(s, new Map([[node, "done"]]))],
  }));
}

function removeNode(
  s: DoubleList,
  node: DoubleNode | null,
  lines: readonly number[],
  { step }: OperationContext,
) {
  const nodes = doubleNodes(s);
  if (!node)
    return step(() => ({
      op: "Empty",
      lines,
      text: "The list is empty, so there is nothing to delete.",
      vars: { size: 0 },
      result: "Nothing changed",
      views: [listView(s)],
    }));
  const { previous, next } = node;
  step(() => ({
    op: "Mark",
    lines,
    text: `${node.value} will be removed. Its own pointers lead to both neighbors, so no search for the previous node is needed.`,
    vars: { size: nodes.length },
    views: [listView(s, new Map([[node, "bad"]]))],
  }));
  if (previous) previous.next = next;
  else s.head = next;
  if (next) next.previous = previous;
  else s.tail = previous;
  step(() => ({
    op: "Bypass",
    lines,
    text: `${previous ? `${previous.value} now points forward` : "The head now points"} ${next ? `to ${next.value}` : "to nothing"}, and ${next ? `${next.value} points back` : "the tail points"} ${previous ? `to ${previous.value}` : "to nothing"}.`,
    vars: { size: nodes.length - 1 },
    views: [listView(s, new Map([[node, "off"]]), nodes)],
  }));
  step(() => ({
    op: "Finished",
    lines,
    text: "No pointer of the list leads to the node any more, so it is discarded.",
    vars: { size: nodes.length - 1 },
    result: `Deleted ${node.value}`,
    views: [listView(s)],
  }));
}

/** Walks to an index from the nearer end and reports each node that is passed. */
function walkTo(s: DoubleList, index: number, line: number, { step }: OperationContext) {
  const nodes = doubleNodes(s);
  const fromTail = index > (nodes.length - 1) / 2;
  const path = fromTail ? nodes.slice(index).reverse() : nodes.slice(0, index + 1);
  path.forEach((node, n) =>
    step(() => ({
      op: n === 0 ? (fromTail ? "Start at tail" : "Start at head") : "Walk",
      lines: [line],
      text:
        n === 0
          ? `Index ${index} is ${fromTail ? "closer to the tail, so walk backward" : "closer to the head, so walk forward"}.`
          : `Follow the ${fromTail ? "previous" : "next"} pointer to ${node.value}.`,
      vars: { index, i: nodes.indexOf(node), size: nodes.length },
      views: [listView(s, new Map([[node, "compare"]]), nodes, { p: node })],
    })),
  );
  return nodes[index] ?? null;
}

export const doublyLinkedList = defineStructure({
  pseudocode: [
    "INSERT-HEAD(L, x)",
    "  insert x before head",
    "INSERT-TAIL(L, x)",
    "  insert x after tail",
    "INSERT-AT(L, i, x)",
    "  walk to node i from the nearer end",
    "  insert x between node i − 1 and node i",
    "DELETE-HEAD(L)",
    "  bypass head; head ← head.next",
    "DELETE-TAIL(L)",
    "  bypass tail; tail ← tail.prev",
    "DELETE-AT(L, i)",
    "  walk to node i from the nearer end",
    "  p.prev.next ← p.next; p.next.prev ← p.prev",
    "READ-BACKWARD(L)",
    "  follow prev from tail until nothing is left",
  ],
  legend: [
    ["idle", "Node"],
    ["compare", "Being visited"],
    ["current", "New node"],
    ["done", "Result"],
    ["bad", "Being removed"],
  ],
  facts: [
    ["Arrows", "Solid arrows are next pointers, dashed arrows are previous pointers."],
    ["Cost", "At both ends: O(1). In the middle: O(n) for the walk, then O(1)."],
  ],
  fields: {},
  example: "insert-tail 12; insert-tail 7; insert-tail 25; insert-tail 3; insert-at 2 18",
  create: (): DoubleList => ({ head: null, tail: null, created: 0 }),
  views: (s) => [listView(s)],
  operations: [
    {
      id: "insert-head",
      label: "Insert at head",
      args: [intArgument("Value", 5)],
      run: (s, context) => insertBetween(s, null, s.head, context.int(0), [1, 2], context),
    },
    {
      id: "insert-tail",
      label: "Insert at tail",
      args: [intArgument("Value", 30)],
      run: (s, context) => insertBetween(s, s.tail, null, context.int(0), [3, 4], context),
    },
    {
      id: "insert-at",
      label: "Insert at index",
      args: [intArgument("Index", 1, 0, LIST_LIMIT), intArgument("Value", 9)],
      run(s, context) {
        const index = context.int(0);
        const size = doubleNodes(s).length;
        if (index > size)
          return context.step(() => ({
            op: "Out of range",
            lines: [5],
            text: `Index ${index} does not exist. With ${size} ${size === 1 ? "node" : "nodes"}, valid positions are 0 to ${size}.`,
            vars: { size, index },
            result: "Nothing changed",
            views: [listView(s)],
          }));
        const after = index < size ? walkTo(s, index, 6, context) : null;
        insertBetween(s, after ? after.previous : s.tail, after, context.int(1), [5, 7], context);
      },
    },
    {
      id: "delete-head",
      label: "Delete head",
      args: [],
      run: (s, context) => removeNode(s, s.head, [8, 9], context),
    },
    {
      id: "delete-tail",
      label: "Delete tail",
      args: [],
      run: (s, context) => removeNode(s, s.tail, [10, 11], context),
    },
    {
      id: "delete-at",
      label: "Delete at index",
      args: [intArgument("Index", 1, 0, LIST_LIMIT)],
      run(s, context) {
        const index = context.int(0);
        const size = doubleNodes(s).length;
        if (index >= size)
          return context.step(() => ({
            op: "Out of range",
            lines: [12],
            text:
              size === 0
                ? "The list is empty, so there is nothing to delete."
                : `Index ${index} does not exist. Valid positions are 0 to ${size - 1}.`,
            vars: { size, index },
            result: "Nothing changed",
            views: [listView(s)],
          }));
        removeNode(s, walkTo(s, index, 13, context), [12, 14], context);
      },
    },
    {
      id: "read-backward",
      label: "Read backward",
      args: [],
      run(s, { step }) {
        const values: number[] = [];
        for (let node = s.tail; node; node = node.previous) {
          const at = node;
          values.push(at.value);
          step(() => ({
            op: "Visit",
            lines: [15, 16],
            text: `Visit ${at.value}, then follow its previous pointer${at.previous ? ` to ${at.previous.value}` : ", which leads to nothing"}.`,
            vars: { visited: values.length },
            views: [listView(s, new Map([[at, "compare"]]))],
          }));
        }
        step(() => ({
          op: "Finished",
          lines: [16],
          text:
            values.length > 0
              ? "A singly linked list cannot be read in this direction without extra memory."
              : "The list is empty.",
          result: values.length > 0 ? values.join(", ") : "Nothing to visit",
          views: [listView(s)],
        }));
      },
    },
  ],
});

const CAPACITY = 8;
interface DequeState {
  slots: (number | null)[];
  front: number;
  size: number;
}
const emptyDeque = (): DequeState => ({
  slots: Array.from({ length: CAPACITY }, () => null),
  front: 0,
  size: 0,
});
const wrap = (i: number) => ((i % CAPACITY) + CAPACITY) % CAPACITY;

export const dequeValues = (d: DequeState): number[] =>
  Array.from({ length: d.size }, (_, i) => d.slots[wrap(d.front + i)] ?? 0);

function dequeView(d: DequeState, marks: Readonly<Record<number, Tone>> = {}): ArrayView {
  return {
    kind: "array",
    title: "Circular array",
    slot: "stage",
    cells: d.slots.map((value, i) => (value === null ? null : { value, tone: marks[i] ?? "idle" })),
    pointers:
      d.size > 0
        ? [
            { name: "front", index: d.front },
            { name: "back", index: wrap(d.front + d.size - 1) },
          ]
        : [{ name: "front", index: d.front }],
  };
}

const push = (end: "front" | "back", lines: readonly number[]) => ({
  id: `push-${end}`,
  label: `Push ${end}`,
  args: [intArgument("Value", end === "front" ? 4 : 12)],
  run(d: DequeState, { int, step }: OperationContext) {
    const x = int(0);
    if (d.size === CAPACITY)
      return step(() => ({
        op: "Overflow",
        lines: [lines[0] ?? 1],
        text: `All ${CAPACITY} slots are in use, so ${x} cannot be added.`,
        vars: { size: d.size },
        result: "Overflow: nothing changed",
        views: [dequeView(d)],
      }));
    const at = end === "front" ? wrap(d.front - 1) : wrap(d.front + d.size);
    step(() => ({
      op: "Find slot",
      lines,
      text: `The free slot ${end === "front" ? "before the front" : "behind the back"} is index ${at}.${end === "front" && d.front === 0 ? " It wraps around to the end of the array." : ""}`,
      formula:
        end === "front"
          ? `(${d.front} − 1) mod ${CAPACITY} = ${at}`
          : `(${d.front} + ${d.size}) mod ${CAPACITY} = ${at}`,
      vars: { x, size: d.size },
      views: [dequeView(d)],
    }));
    d.slots[at] = x;
    d.size++;
    if (end === "front") d.front = at;
    step(() => ({
      op: "Store",
      lines,
      text: `${x} is the new ${end}. No other value had to move.`,
      vars: { x, size: d.size },
      result: `Pushed ${x} at the ${end}`,
      views: [dequeView(d, { [at]: "current" })],
    }));
  },
});
const pop = (end: "front" | "back", lines: readonly number[]) => ({
  id: `pop-${end}`,
  label: `Pop ${end}`,
  args: [],
  run(d: DequeState, { step }: OperationContext) {
    const at = end === "front" ? d.front : wrap(d.front + d.size - 1);
    const x = d.slots[at];
    if (d.size === 0 || x === null || x === undefined)
      return step(() => ({
        op: "Underflow",
        lines: [lines[0] ?? 1],
        text: "The deque is empty, so there is nothing to remove.",
        vars: { size: 0 },
        result: "Underflow: nothing changed",
        views: [dequeView(d)],
      }));
    step(() => ({
      op: `Read ${end}`,
      lines,
      text: `${x} at index ${at} is the ${end}.`,
      vars: { x, size: d.size },
      views: [dequeView(d, { [at]: "bad" })],
    }));
    d.slots[at] = null;
    d.size--;
    if (end === "front") d.front = wrap(d.front + 1);
    step(() => ({
      op: end === "front" ? "Advance front" : "Shrink",
      lines,
      text:
        end === "front"
          ? `The front moves on to index ${d.front}.`
          : "The size shrinks by one, which moves the back one slot toward the front.",
      vars: { x, size: d.size },
      result: `Popped ${x} from the ${end}`,
      views: [dequeView(d)],
    }));
  },
});

export const deque = defineStructure({
  pseudocode: [
    "PUSH-FRONT(D, x)",
    "  error if full; front ← (front − 1) mod capacity",
    "  D[front] ← x; size ← size + 1",
    "PUSH-BACK(D, x)",
    "  error if full; D[(front + size) mod capacity] ← x",
    "  size ← size + 1",
    "POP-FRONT(D)",
    "  error if empty; x ← D[front]",
    "  front ← (front + 1) mod capacity; size ← size − 1",
    "POP-BACK(D)",
    "  error if empty; x ← D[(front + size − 1) mod capacity]",
    "  size ← size − 1",
    "PEEK(D)",
    "  return D[front] and the value at the back",
  ],
  legend: [
    ["idle", "Stored"],
    ["current", "Just added or read"],
    ["bad", "Being removed"],
  ],
  facts: [
    ["Cost", "Every operation takes O(1), because nothing is ever shifted."],
    [
      "As other structures",
      "Using one end only gives a stack. Adding at the back and removing at the front gives a queue.",
    ],
  ],
  fields: {},
  example: "push-back 7; push-back 3; push-back 9; pop-front; push-front 5; push-front 8",
  create: emptyDeque,
  views: (d) => [dequeView(d)],
  operations: [
    push("front", [1, 2, 3]),
    push("back", [4, 5, 6]),
    pop("front", [7, 8, 9]),
    pop("back", [10, 11, 12]),
    {
      id: "peek",
      label: "Peek",
      args: [],
      run(d, { step }) {
        const values = dequeValues(d);
        if (values.length === 0)
          return step(() => ({
            op: "Empty",
            lines: [13, 14],
            text: "The deque is empty, so it has neither front nor back.",
            vars: { size: 0 },
            result: "Empty",
            views: [dequeView(d)],
          }));
        step(() => ({
          op: "Peek",
          lines: [13, 14],
          text: "Peeking reads both ends without removing anything.",
          vars: { size: d.size },
          result: `Front ${values[0]}, back ${values.at(-1)}`,
          views: [dequeView(d, { [d.front]: "current", [wrap(d.front + d.size - 1)]: "current" })],
        }));
      },
    },
  ],
});
