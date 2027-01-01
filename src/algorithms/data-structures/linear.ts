import { defineStructure, intArgument } from "@/algorithms/shared/structure";
import type { ArrayView, LinkedView, Tone } from "@/types/view";

const CAPACITY = 10;
type Marks = Readonly<Record<number, Tone>>;

function stackView(items: readonly number[], marks: Marks = {}): ArrayView {
  return {
    kind: "array",
    title: "Stack, bottom to top",
    slot: "stage",
    cells: Array.from({ length: CAPACITY }, (_, i) => {
      const value = items[i];
      return value === undefined ? null : { value, tone: marks[i] ?? "idle" };
    }),
    pointers: items.length > 0 ? [{ name: "top", index: items.length - 1 }] : [],
  };
}

export const stack = defineStructure({
  pseudocode: [
    "PUSH(S, x)",
    "  if S is full: overflow",
    "  top ← top + 1; S[top] ← x",
    "POP(S)",
    "  if S is empty: underflow",
    "  x ← S[top]; top ← top − 1; return x",
    "PEEK(S)",
    "  if S is empty: underflow",
    "  return S[top]",
    "CLEAR(S)",
    "  top ← −1",
  ],
  legend: [
    ["idle", "Stored"],
    ["current", "Being used"],
    ["bad", "Being removed"],
  ],
  facts: [
    ["Cost", "Push, pop, peek and clear all take O(1)."],
    ["Capacity", `This view shows a fixed array of ${CAPACITY} slots.`],
  ],
  fields: {},
  example: "push 4; push 8; push 15; push 16",
  create: () => ({ items: [] as number[] }),
  views: ({ items }) => [stackView(items)],
  operations: [
    {
      id: "push",
      label: "Push",
      args: [intArgument("Value", 23)],
      run(s, { int, step }) {
        const x = int(0);
        const views = (marks?: Marks) => [stackView([...s.items], marks)];
        if (s.items.length === CAPACITY)
          return step(() => ({
            op: "Overflow",
            lines: [1, 2],
            text: `All ${CAPACITY} slots are in use, so ${x} cannot be pushed.`,
            vars: { size: s.items.length },
            result: "Overflow: nothing changed",
            views: views(),
          }));
        step(() => ({
          op: "Push",
          lines: [1, 2],
          text: `${x} will go on top of ${s.items.length > 0 ? s.items.at(-1) : "the empty stack"}.`,
          vars: { x, size: s.items.length },
          views: views(),
        }));
        s.items.push(x);
        const at = s.items.length - 1;
        step(() => ({
          op: "Store",
          lines: [3],
          text: `The top moves to index ${at} and ${x} is stored there. Nothing below it is touched.`,
          vars: { x, size: s.items.length },
          result: `Pushed ${x}`,
          views: views({ [at]: "current" }),
        }));
      },
    },
    {
      id: "pop",
      label: "Pop",
      args: [],
      run(s, { step }) {
        const at = s.items.length - 1;
        const x = s.items[at];
        if (x === undefined)
          return step(() => ({
            op: "Underflow",
            lines: [4, 5],
            text: "The stack is empty, so there is nothing to pop.",
            vars: { size: 0 },
            result: "Underflow: nothing changed",
            views: [stackView([])],
          }));
        step(() => ({
          op: "Read top",
          lines: [4, 6],
          text: `${x} was pushed last, so it is popped first.`,
          vars: { x, size: s.items.length },
          views: [stackView([...s.items], { [at]: "bad" })],
        }));
        s.items.pop();
        step(() => ({
          op: "Remove",
          lines: [6],
          text: `The top moves down one position.`,
          vars: { x, size: s.items.length },
          result: `Popped ${x}`,
          views: [stackView([...s.items])],
        }));
      },
    },
    {
      id: "peek",
      label: "Peek",
      args: [],
      run(s, { step }) {
        const at = s.items.length - 1;
        const x = s.items[at];
        if (x === undefined)
          return step(() => ({
            op: "Underflow",
            lines: [7, 8],
            text: "The stack is empty, so it has no top.",
            vars: { size: 0 },
            result: "Underflow",
            views: [stackView([])],
          }));
        step(() => ({
          op: "Peek",
          lines: [7, 9],
          text: "Peeking reads the top value without removing it.",
          vars: { size: s.items.length },
          result: `Top is ${x}`,
          views: [stackView([...s.items], { [at]: "current" })],
        }));
      },
    },
    {
      id: "clear",
      label: "Clear",
      args: [],
      run(s, { step }) {
        s.items = [];
        step(() => ({
          op: "Clear",
          lines: [10, 11],
          text: "Resetting the top is enough. Old values are simply overwritten later.",
          vars: { size: 0 },
          result: "The stack is empty",
          views: [stackView([])],
        }));
      },
    },
  ],
});

interface QueueState {
  slots: (number | null)[];
  front: number;
  size: number;
}
const rearOf = (q: QueueState) => (q.front + q.size - 1 + CAPACITY) % CAPACITY;
function queueView(q: QueueState, marks: Marks = {}): ArrayView {
  return {
    kind: "array",
    title: "Queue, stored in a circular buffer",
    slot: "stage",
    cells: q.slots.map((value, i) => (value === null ? null : { value, tone: marks[i] ?? "idle" })),
    pointers:
      q.size > 0
        ? [
            { name: "front", index: q.front },
            { name: "rear", index: rearOf(q) },
          ]
        : [],
  };
}
const emptyQueue = (): QueueState => ({
  slots: Array.from({ length: CAPACITY }, () => null),
  front: 0,
  size: 0,
});

export const queue = defineStructure({
  pseudocode: [
    "ENQUEUE(Q, x)",
    "  if size = capacity: overflow",
    "  Q[(front + size) mod capacity] ← x",
    "  size ← size + 1",
    "DEQUEUE(Q)",
    "  if size = 0: underflow",
    "  x ← Q[front]",
    "  front ← (front + 1) mod capacity; size ← size − 1",
    "  return x",
    "PEEK(Q)",
    "  return Q[front], or underflow if size = 0",
    "CLEAR(Q)",
    "  front ← 0; size ← 0",
  ],
  legend: [
    ["idle", "Stored"],
    ["current", "Being used"],
    ["bad", "Being removed"],
  ],
  facts: [
    ["Cost", "Enqueue, dequeue and peek take O(1), because nothing is ever shifted."],
    ["Wrapping", `After index ${CAPACITY - 1}, the rear continues at index 0.`],
  ],
  fields: {},
  example: "enqueue 7; enqueue 3; enqueue 9; dequeue; enqueue 5",
  create: emptyQueue,
  views: (q) => [queueView(q)],
  operations: [
    {
      id: "enqueue",
      label: "Enqueue",
      args: [intArgument("Value", 12)],
      run(q, { int, step }) {
        const x = int(0);
        if (q.size === CAPACITY)
          return step(() => ({
            op: "Overflow",
            lines: [1, 2],
            text: `All ${CAPACITY} slots are in use, so ${x} cannot join.`,
            vars: { size: q.size },
            result: "Overflow: nothing changed",
            views: [queueView(q)],
          }));
        const at = (q.front + q.size) % CAPACITY;
        step(() => ({
          op: "Find rear",
          lines: [1, 3],
          text: `The first free slot behind the rear is index ${at}.`,
          formula: `(${q.front} + ${q.size}) mod ${CAPACITY} = ${at}`,
          vars: { x, size: q.size },
          views: [queueView(q)],
        }));
        q.slots[at] = x;
        q.size++;
        step(() => ({
          op: "Store",
          lines: [3, 4],
          text: `${x} joins at the rear and will leave after everything before it.`,
          vars: { x, size: q.size },
          result: `Enqueued ${x}`,
          views: [queueView(q, { [at]: "current" })],
        }));
      },
    },
    {
      id: "dequeue",
      label: "Dequeue",
      args: [],
      run(q, { step }) {
        const at = q.front;
        const x = q.slots[at];
        if (q.size === 0 || x === null || x === undefined)
          return step(() => ({
            op: "Underflow",
            lines: [5, 6],
            text: "The queue is empty, so there is nothing to remove.",
            vars: { size: 0 },
            result: "Underflow: nothing changed",
            views: [queueView(q)],
          }));
        step(() => ({
          op: "Read front",
          lines: [5, 7],
          text: `${x} has waited longest, so it leaves first.`,
          vars: { x, size: q.size },
          views: [queueView(q, { [at]: "bad" })],
        }));
        q.slots[at] = null;
        q.front = (at + 1) % CAPACITY;
        q.size--;
        step(() => ({
          op: "Advance front",
          lines: [8, 9],
          text: "The front moves on to the next slot. No other value has to move.",
          formula: `(${at} + 1) mod ${CAPACITY} = ${q.front}`,
          vars: { x, size: q.size },
          result: `Dequeued ${x}`,
          views: [queueView(q)],
        }));
      },
    },
    {
      id: "peek",
      label: "Peek",
      args: [],
      run(q, { step }) {
        const x = q.slots[q.front];
        if (q.size === 0)
          return step(() => ({
            op: "Underflow",
            lines: [10, 11],
            text: "The queue is empty, so it has no front.",
            vars: { size: 0 },
            result: "Underflow",
            views: [queueView(q)],
          }));
        step(() => ({
          op: "Peek",
          lines: [10, 11],
          text: "Peeking reads the front value without removing it.",
          vars: { size: q.size },
          result: `Front is ${x}`,
          views: [queueView(q, { [q.front]: "current" })],
        }));
      },
    },
    {
      id: "clear",
      label: "Clear",
      args: [],
      run(q, { step }) {
        Object.assign(q, emptyQueue());
        step(() => ({
          op: "Clear",
          lines: [12, 13],
          text: "Front and size are reset.",
          vars: { size: 0 },
          result: "The queue is empty",
          views: [queueView(q)],
        }));
      },
    },
  ],
});

interface ListNode {
  readonly id: string;
  readonly value: number;
  next: ListNode | null;
}
interface ListState {
  head: ListNode | null;
  created: number;
}
const LIST_LIMIT = 12;
export function listNodes({ head }: ListState): ListNode[] {
  const nodes: ListNode[] = [];
  for (let node = head; node; node = node.next) nodes.push(node);
  return nodes;
}
function linkedView(
  nodes: readonly ListNode[],
  pointers: Readonly<Record<string, ListNode | null>>,
  tones: ReadonlyMap<ListNode, Tone> = new Map(),
): LinkedView {
  return {
    kind: "linked",
    title: "Linked list",
    slot: "stage",
    nodes: nodes.map((n) => ({
      id: n.id,
      label: String(n.value),
      tone: tones.get(n) ?? "idle",
      next: n.next?.id ?? null,
    })),
    pointers: Object.entries(pointers).map(([name, node]) => ({ name, node: node?.id ?? null })),
  };
}
const mark = (node: ListNode | null | undefined, tone: Tone) => new Map(node ? [[node, tone]] : []);

function insertAt(
  s: ListState,
  index: number,
  x: number,
  lines: { walk: number; link: number; head: number },
  step: (build: () => import("@/types/step").StepInput) => void,
) {
  const nodes = listNodes(s);
  const size = nodes.length;
  if (size === LIST_LIMIT)
    return step(() => ({
      op: "Limit",
      lines: [1],
      text: `This view shows at most ${LIST_LIMIT} nodes, so ${x} was not inserted.`,
      vars: { size },
      result: "Nothing changed",
      views: [linkedView(nodes, { head: s.head })],
    }));
  if (index < 0 || index > size)
    return step(() => ({
      op: "Out of range",
      lines: [9, 10],
      text: `Index ${index} does not exist. With ${size} ${size === 1 ? "node" : "nodes"}, valid positions are 0 to ${size}.`,
      vars: { size, index },
      result: "Nothing changed",
      views: [linkedView(nodes, { head: s.head })],
    }));
  const node: ListNode = { id: `n${s.created++}`, value: x, next: null };
  if (index === 0) {
    const shown = [node, ...nodes];
    step(() => ({
      op: "Create node",
      lines: [lines.head],
      text: `A new node holds ${x}. It does not point anywhere yet.`,
      vars: { x, size },
      views: [linkedView(shown, { head: s.head }, mark(node, "current"))],
    }));
    node.next = s.head;
    step(() => ({
      op: "Link",
      lines: [lines.head],
      text: s.head
        ? `It points to the old head, ${s.head.value}.`
        : "The list was empty, so it points to nothing.",
      vars: { x, size },
      views: [linkedView(shown, { head: s.head }, mark(node, "current"))],
    }));
    s.head = node;
    return step(() => ({
      op: "Move head",
      lines: [lines.head],
      text: `The head now points to ${x}. No other node was touched, so this takes O(1).`,
      vars: { x, size: size + 1 },
      result: `Inserted ${x} at the head`,
      views: [linkedView(shown, { head: s.head }, mark(node, "done"))],
    }));
  }
  let before = nodes[0];
  for (let i = 0; i < index; i++) {
    before = nodes[i];
    const at = before;
    step(() => ({
      op: "Walk",
      lines: [lines.walk],
      text: `Node ${i} holds ${at?.value}. ${i === index - 1 ? "The new node goes right after it." : "Follow its pointer."}`,
      vars: { x, size, i },
      views: [linkedView(nodes, { head: s.head, p: at ?? null }, mark(at, "compare"))],
    }));
  }
  if (!before) return;
  const previous = before;
  const shown = [...nodes.slice(0, index), node, ...nodes.slice(index)];
  node.next = previous.next;
  step(() => ({
    op: "Link new node",
    lines: [lines.link],
    text: `The new node ${x} first points to what follows ${previous.value}. Doing this first keeps the rest of the list reachable.`,
    vars: { x, size },
    views: [linkedView(shown, { head: s.head, p: previous }, mark(node, "current"))],
  }));
  previous.next = node;
  step(() => ({
    op: "Relink",
    lines: [lines.link],
    text: `Then ${previous.value} points to the new node.`,
    vars: { x, size: size + 1 },
    result: `Inserted ${x} at index ${index}`,
    views: [linkedView(shown, { head: s.head, p: previous }, mark(node, "done"))],
  }));
}

export const linkedList = defineStructure({
  pseudocode: [
    "INSERT-HEAD(L, x)",
    "  node ← new node(x); node.next ← head; head ← node",
    "INSERT-TAIL(L, x)",
    "  if L is empty: INSERT-HEAD(L, x)",
    "  p ← head; while p.next exists: p ← p.next",
    "  p.next ← new node(x)",
    "INSERT-AT(L, i, x)",
    "  if i = 0: INSERT-HEAD(L, x)",
    "  p ← node i − 1; error if it does not exist",
    "  node.next ← p.next; p.next ← node",
    "DELETE-AT(L, i)",
    "  if i = 0: head ← head.next",
    "  else p ← node i − 1; p.next ← p.next.next",
    "SEARCH(L, x)",
    "  follow next from head until x is found",
    "REVERSE(L)",
    "  prev ← none; cur ← head",
    "  while cur exists",
    "    next ← cur.next; cur.next ← prev",
    "    prev ← cur; cur ← next",
    "  head ← prev",
  ],
  legend: [
    ["idle", "Node"],
    ["compare", "Being visited"],
    ["current", "New or relinked"],
    ["done", "Result"],
    ["bad", "Being removed"],
  ],
  facts: [
    [
      "Cost",
      "At the head: O(1). Everything that walks the list, including inserting at the tail: O(n).",
    ],
  ],
  fields: {},
  example: "insert-tail 12; insert-tail 7; insert-tail 25; insert-tail 3; insert-at 2 18",
  create: (): ListState => ({ head: null, created: 0 }),
  views: (s) => [linkedView(listNodes(s), { head: s.head })],
  operations: [
    {
      id: "insert-head",
      label: "Insert at head",
      args: [intArgument("Value", 5)],
      run: (s, { int, step }) => insertAt(s, 0, int(0), { walk: 5, link: 6, head: 2 }, step),
    },
    {
      id: "insert-tail",
      label: "Insert at tail",
      args: [intArgument("Value", 30)],
      run: (s, { int, step }) =>
        insertAt(s, listNodes(s).length, int(0), { walk: 5, link: 6, head: 4 }, step),
    },
    {
      id: "insert-at",
      label: "Insert at index",
      args: [intArgument("Index", 1, 0, LIST_LIMIT), intArgument("Value", 9)],
      run: (s, { int, step }) => insertAt(s, int(0), int(1), { walk: 9, link: 10, head: 8 }, step),
    },
    {
      id: "delete-at",
      label: "Delete at index",
      args: [intArgument("Index", 1, 0, LIST_LIMIT)],
      run(s, { int, step }) {
        const index = int(0);
        const nodes = listNodes(s);
        const size = nodes.length;
        const target = nodes[index];
        if (!target)
          return step(() => ({
            op: "Out of range",
            lines: [11],
            text:
              size === 0
                ? "The list is empty, so there is nothing to delete."
                : `Index ${index} does not exist. Valid positions are 0 to ${size - 1}.`,
            vars: { size, index },
            result: "Nothing changed",
            views: [linkedView(nodes, { head: s.head })],
          }));
        for (let i = 0; i < index; i++)
          step(() => ({
            op: "Walk",
            lines: [13],
            text: `Node ${i} holds ${nodes[i]?.value}. ${i === index - 1 ? "It comes right before the node to delete." : "Follow its pointer."}`,
            vars: { size, i },
            views: [
              linkedView(nodes, { head: s.head, p: nodes[i] ?? null }, mark(nodes[i], "compare")),
            ],
          }));
        const previous = nodes[index - 1] ?? null;
        step(() => ({
          op: "Mark",
          lines: [index === 0 ? 12 : 13],
          text: `${target.value} at index ${index} will be removed.`,
          vars: { size, index },
          views: [linkedView(nodes, { head: s.head, p: previous }, mark(target, "bad"))],
        }));
        if (previous) previous.next = target.next;
        else s.head = target.next;
        step(() => ({
          op: "Bypass",
          lines: [index === 0 ? 12 : 13],
          text: previous
            ? `${previous.value} now points past ${target.value}, which is no longer reachable from the head.`
            : `The head now points past ${target.value}.`,
          vars: { size: size - 1 },
          views: [linkedView(nodes, { head: s.head, p: previous }, mark(target, "off"))],
        }));
        step(() => ({
          op: "Finished",
          lines: [index === 0 ? 12 : 13],
          text: "The unreachable node is discarded.",
          vars: { size: size - 1 },
          result: `Deleted ${target.value}`,
          views: [linkedView(listNodes(s), { head: s.head })],
        }));
      },
    },
    {
      id: "search",
      label: "Search",
      args: [intArgument("Value", 25)],
      run(s, { int, step }) {
        const x = int(0);
        const nodes = listNodes(s);
        for (const [i, node] of nodes.entries()) {
          const found = node.value === x;
          step(() => ({
            op: found ? "Found" : "Visit",
            lines: [14, 15],
            text: found ? `Node ${i} holds ${x}.` : `Node ${i} holds ${node.value}, not ${x}.`,
            vars: { x, i, size: nodes.length },
            ...(found && { result: `Found ${x} at index ${i}` }),
            views: [
              linkedView(nodes, { head: s.head, p: node }, mark(node, found ? "done" : "compare")),
            ],
          }));
          if (found) return;
        }
        step(() => ({
          op: "Not found",
          lines: [15],
          text:
            nodes.length === 0
              ? "The list is empty."
              : "The last node points to nothing, so every node was checked.",
          vars: { x, size: nodes.length },
          result: `${x} is not in the list`,
          views: [linkedView(nodes, { head: s.head })],
        }));
      },
    },
    {
      id: "reverse",
      label: "Reverse",
      args: [],
      run(s, { step }) {
        const nodes = listNodes(s);
        let previous: ListNode | null = null;
        let current = s.head;
        step(() => ({
          op: "Initialize",
          lines: [16, 17],
          text: "Each pointer will be turned around, one node at a time.",
          vars: { size: nodes.length },
          views: [linkedView(nodes, { head: s.head, cur: s.head })],
        }));
        while (current) {
          const node: ListNode = current;
          const before: ListNode | null = previous;
          const next: ListNode | null = node.next;
          node.next = before;
          step(() => ({
            op: "Turn pointer",
            lines: [18, 19],
            text: `${node.value} now points ${before ? `back to ${before.value}` : "to nothing, because it becomes the last node"}. The old next node is remembered so it is not lost.`,
            vars: { size: nodes.length },
            views: [linkedView(nodes, { prev: before, cur: node, next }, mark(node, "current"))],
          }));
          previous = node;
          current = next;
        }
        s.head = previous;
        step(() => ({
          op: "Move head",
          lines: [21],
          text: s.head
            ? `The last node, ${s.head.value}, becomes the head.`
            : "An empty list stays empty.",
          vars: { size: nodes.length },
          views: [linkedView(nodes, { head: s.head }, mark(s.head, "done"))],
        }));
        step(() => ({
          op: "Finished",
          lines: [21],
          text: "This is the same list drawn from its new head. No node was created or copied.",
          vars: { size: nodes.length },
          result: "The list is reversed",
          views: [linkedView(listNodes(s), { head: s.head })],
        }));
      },
    },
  ],
});
