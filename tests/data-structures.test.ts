import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as ds from "@/algorithms/data-structures";
import { dequeValues, doubleNodes } from "@/algorithms/data-structures/double-ended";
import { redBlackKeys, type RedBlackNode } from "@/algorithms/data-structures/red-black-tree";
import { bucketOf } from "@/algorithms/data-structures/hash-table";
import { listNodes } from "@/algorithms/data-structures/linear";
import { balanceOf, keysInOrder, type SearchNode } from "@/algorithms/data-structures/search-trees";
import { wordsIn } from "@/algorithms/data-structures/trie";
import { representative } from "@/algorithms/data-structures/union-find";
import { silentRecorder as silent, TraceRecorder } from "@/engine/recorder";
import type { Operation } from "@/types/input";
import { lastStep } from "./helpers";

const op = (name: string, ...args: (string | number)[]): Operation => ({ op: name, args });
const ascending = (a: number, b: number) => a - b;
const key = fc.integer({ min: 0, max: 20 });
const between = (...options: fc.Arbitrary<Operation>[]) =>
  fc.array(fc.oneof(...options), { maxLength: 40 });

describe("stack and queue", () => {
  const values = fc.integer({ min: 0, max: 99 });

  it("follow last-in-first-out and first-in-first-out order", () => {
    const removed = (module: typeof ds.stack | typeof ds.queue, log: Operation[]) => {
      const recorder = new TraceRecorder();
      module.run({ log }, recorder);
      return lastStep(recorder.finish()).result ?? "";
    };
    const operations = between(
      values.map((v) => op("add", v)),
      fc.constant(op("remove")),
    );
    fc.assert(
      fc.property(operations, (list) => {
        const model: number[] = [];
        const pushes = list.map((o) => (o.op === "add" ? op("push", ...o.args) : op("pop")));
        for (const o of pushes) {
          if (o.op === "pop") model.pop();
          else if (model.length < 10) model.push(Number(o.args[0]));
        }
        expect(ds.stack.run({ log: pushes }, silent).items).toEqual(model);

        const waiting: number[] = [];
        const enqueues = list.map((o) =>
          o.op === "add" ? op("enqueue", ...o.args) : op("dequeue"),
        );
        for (const o of enqueues) {
          if (o.op === "dequeue") waiting.shift();
          else if (waiting.length < 10) waiting.push(Number(o.args[0]));
        }
        const { slots, front, size } = ds.queue.run({ log: enqueues }, silent);
        expect(Array.from({ length: size }, (_, i) => slots[(front + i) % slots.length])).toEqual(
          waiting,
        );
      }),
    );
    expect(removed(ds.stack, [op("push", 1), op("push", 2), op("pop")])).toBe("Popped 2");
    expect(removed(ds.queue, [op("enqueue", 1), op("enqueue", 2), op("dequeue")])).toBe(
      "Dequeued 1",
    );
    expect(removed(ds.stack, [op("pop")])).toContain("Underflow");
    expect(removed(ds.queue, [op("dequeue")])).toContain("Underflow");
  });
});

describe("linked list", () => {
  it("matches an array model for every operation, including reversal", () => {
    const index = fc.integer({ min: 0, max: 13 });
    const log = between(
      key.map((v) => op("insert-head", v)),
      key.map((v) => op("insert-tail", v)),
      fc.tuple(index, key).map(([i, v]) => op("insert-at", i, v)),
      index.map((i) => op("delete-at", i)),
      fc.constant(op("reverse")),
      key.map((v) => op("search", v)),
    );
    fc.assert(
      fc.property(log, (log) => {
        let model: number[] = [];
        for (const { op: name, args } of log) {
          const [a = 0, b = 0] = args.map(Number);
          const at = name === "insert-head" ? 0 : name === "insert-tail" ? model.length : a;
          if (name.startsWith("insert") && model.length < 12 && at <= model.length)
            model.splice(at, 0, name === "insert-at" ? b : a);
          if (name === "delete-at") model.splice(a, 1);
          if (name === "reverse") model = model.reverse();
        }
        expect(listNodes(ds.linkedList.run({ log }, silent)).map((n) => n.value)).toEqual(model);
      }),
      { numRuns: 200 },
    );
  });
});

describe("search trees", () => {
  const log = between(
    key.map((k) => op("insert", k)),
    key.map((k) => op("insert", k)),
    key.map((k) => op("delete", k)),
  );
  const expected = (log: Operation[]) => {
    const keys = new Set<number>();
    for (const { op: name, args } of log) {
      if (name === "insert") keys.add(Number(args[0]));
      else keys.delete(Number(args[0]));
    }
    return [...keys].sort(ascending);
  };
  const checkBalanced = (node: SearchNode | null): number => {
    if (!node) return 0;
    const height = 1 + Math.max(checkBalanced(node.left), checkBalanced(node.right));
    expect(node.height).toBe(height);
    expect(Math.abs(balanceOf(node))).toBeLessThanOrEqual(1);
    return height;
  };

  it("keep sorted order through insertions and deletions, and AVL stays balanced", () => {
    fc.assert(
      fc.property(log, (log) => {
        expect(keysInOrder(ds.binarySearchTree.run({ log }, silent).root)).toEqual(expected(log));
        const avl = ds.avlTree.run({ log }, silent);
        expect(keysInOrder(avl.root)).toEqual(expected(log));
        checkBalanced(avl.root);
      }),
      { numRuns: 300 },
    );
  });

  it.each([
    ["Left", [10, 20, 30]],
    ["Right", [30, 20, 10]],
    ["Left-right", [30, 10, 20]],
    ["Right-left", [10, 30, 20]],
  ])("performs a %s rotation", (name, keys) => {
    const recorder = new TraceRecorder();
    const { root } = ds.avlTree.run({ log: keys.map((k) => op("insert", k)) }, recorder);
    expect(root?.key).toBe(20);
    expect(recorder.finish().summaries.map((s) => s.op)).toContain(`${name} rotation`);
  });

  it("traverses in the three standard orders", () => {
    const base = [50, 30, 70, 20, 40].map((k) => op("insert", k));
    const result = (name: string) => {
      const recorder = new TraceRecorder();
      ds.binarySearchTree.run({ log: [...base, op(name)] }, recorder);
      return lastStep(recorder.finish()).result;
    };
    expect(result("inorder")).toBe("20, 30, 40, 50, 70");
    expect(result("preorder")).toBe("50, 30, 20, 40, 70");
    expect(result("postorder")).toBe("20, 40, 30, 70, 50");
    expect(result("minimum")).toContain("20");
    expect(result("maximum")).toContain("70");
  });
});

describe("binary heap", () => {
  it("keeps heap order and always extracts the extreme value", () => {
    const log = between(
      key.map((v) => op("insert", v)),
      key.map((v) => op("insert", v)),
      fc.constant(op("extract")),
      fc.array(key, { maxLength: 12 }).map((v) => op("build", v.join(" "))),
    );
    fc.assert(
      fc.property(log, fc.constantFrom("min", "max"), (log, order) => {
        const sort = (a: number, b: number) => (order === "min" ? a - b : b - a);
        let model: number[] = [];
        for (const { op: name, args } of log) {
          if (name === "insert" && model.length < 15)
            model = [...model, Number(args[0])].sort(sort);
          if (name === "extract") model.shift();
          if (name === "build")
            model = String(args[0]).split(" ").filter(Boolean).map(Number).sort(sort);
        }
        const { items } = ds.binaryHeap.run({ order, log }, silent);
        expect([...items].sort(sort)).toEqual(model);
        items.forEach(
          (v, i) => i > 0 && expect(sort(items[(i - 1) >> 1] ?? v, v)).toBeLessThanOrEqual(0),
        );
      }),
    );
  });
});

describe("trie", () => {
  it("behaves like a set of words, so deletions keep shared prefixes", () => {
    const word = fc.string({ unit: fc.constantFrom("a", "b"), minLength: 1, maxLength: 4 });
    fc.assert(
      fc.property(
        between(
          word.map((w) => op("insert", w)),
          word.map((w) => op("delete", w)),
        ),
        (log) => {
          const model = new Set<string>();
          for (const { op: name, args } of log) {
            if (name === "insert") model.add(String(args[0]));
            else model.delete(String(args[0]));
          }
          const { root } = ds.trie.run({ log }, silent);
          expect(wordsIn(root).sort()).toEqual([...model].sort());
          // No dead branches: every leaf other than the root ends a word.
          const check = (node: typeof root, isRoot = false) => {
            if (node.children.size === 0 && !isRoot) expect(node.isWord).toBe(true);
            node.children.forEach((child) => check(child));
          };
          check(root, true);
        },
      ),
    );
  });
});

describe("hash table", () => {
  it("behaves like a map through collisions and resizing", () => {
    const name = fc.string({ unit: fc.constantFrom("a", "b", "c"), minLength: 1, maxLength: 3 });
    fc.assert(
      fc.property(
        between(
          fc.tuple(name, key).map(([k, v]) => op("insert", k, v)),
          name.map((k) => op("delete", k)),
        ),
        fc.integer({ min: 2, max: 12 }),
        (log, capacity) => {
          const model = new Map<string, number>();
          let limited = false;
          for (const { op: kind, args } of log) {
            const k = String(args[0]);
            if (kind === "insert") model.set(k, Number(args[1]));
            else model.delete(k);
            limited ||= model.size > 9;
          }
          if (limited) return;
          const { buckets } = ds.hashTable.run({ capacity, log }, silent);
          expect(new Map(buckets.flat().map((e) => [e.key, e.value]))).toEqual(model);
          buckets.forEach((chain, i) =>
            chain.forEach((e) => expect(bucketOf(e.key, buckets.length)).toBe(i)),
          );
          expect(buckets.flat().length / buckets.length).toBeLessThanOrEqual(0.75);
        },
      ),
    );
  });
});

describe("union-find", () => {
  it("tracks the same components with every combination of optimizations", () => {
    const element = fc.integer({ min: 0, max: 7 });
    const operations = fc.array(
      fc.oneof(
        fc.tuple(element, element).map(([a, b]) => op("union", a, b)),
        element.map((a) => op("find", a)),
      ),
      { maxLength: 20 },
    );
    fc.assert(
      fc.property(
        operations,
        fc.constantFrom("rank", "size", "none"),
        fc.boolean(),
        (list, strategy, compress) => {
          const groups = Array.from({ length: 8 }, (_, i) => i);
          for (const { op: name, args } of list) {
            const [a, b] = args.map((x) => groups[Number(x)]);
            if (name === "union")
              groups.forEach((g, i) => {
                if (g === a) groups[i] = b ?? g;
              });
          }
          const log = [...groups.map((_, i) => op("make", i)), ...list];
          const state = ds.unionFind.run({ strategy, compress, log }, silent);
          for (let i = 0; i < 8; i++)
            for (let j = 0; j < 8; j++)
              expect(representative(state, i) === representative(state, j)).toBe(
                groups[i] === groups[j],
              );
        },
      ),
    );
  });

  it("compresses the path during Find", () => {
    const log = [0, 1, 2, 3]
      .map((i) => op("make", i))
      .concat(op("union", 0, 1), op("union", 1, 2), op("union", 2, 3));
    const chain = ds.unionFind.run({ strategy: "none", compress: false, log }, silent);
    expect([...chain.parent.values()]).toEqual([1, 2, 3, 3]);
    const flat = ds.unionFind.run(
      { strategy: "none", compress: true, log: [...log, op("find", 0)] },
      silent,
    );
    expect([...flat.parent.values()]).toEqual([3, 3, 3, 3]);
  });
});

describe("doubly linked list and deque", () => {
  it("the list matches an array model, and both directions agree", () => {
    const index = fc.integer({ min: 0, max: 12 });
    const log = between(
      key.map((v) => op("insert-head", v)),
      key.map((v) => op("insert-tail", v)),
      fc.tuple(index, key).map(([i, v]) => op("insert-at", i, v)),
      index.map((i) => op("delete-at", i)),
      fc.constantFrom(op("delete-head"), op("delete-tail"), op("read-backward")),
    );
    fc.assert(
      fc.property(log, (log) => {
        const model: number[] = [];
        for (const { op: name, args } of log) {
          const [a = 0, b = 0] = args.map(Number);
          const hasRoom = model.length < 12;
          if (name === "insert-head" && hasRoom) model.unshift(a);
          if (name === "insert-tail" && hasRoom) model.push(a);
          if (name === "insert-at" && hasRoom && a <= model.length) model.splice(a, 0, b);
          if (name === "delete-at" && a < model.length) model.splice(a, 1);
          if (name === "delete-head") model.shift();
          if (name === "delete-tail") model.pop();
        }
        const list = ds.doublyLinkedList.run({ log }, silent);
        const forward = doubleNodes(list);
        expect(forward.map((n) => n.value)).toEqual(model);
        const backward: number[] = [];
        for (let node = list.tail; node; node = node.previous) backward.unshift(node.value);
        expect(backward).toEqual(model);
      }),
    );
  });

  it("the deque matches an array model", () => {
    const log = between(
      key.map((v) => op("push-front", v)),
      key.map((v) => op("push-back", v)),
      fc.constantFrom(op("pop-front"), op("pop-back"), op("peek")),
    );
    fc.assert(
      fc.property(log, (log) => {
        const model: number[] = [];
        for (const { op: name, args } of log) {
          const x = Number(args[0]);
          if (name === "push-front" && model.length < 8) model.unshift(x);
          if (name === "push-back" && model.length < 8) model.push(x);
          if (name === "pop-front") model.shift();
          if (name === "pop-back") model.pop();
        }
        expect(dequeValues(ds.deque.run({ log }, silent))).toEqual(model);
      }),
    );
  });
});

describe("segment tree and Fenwick tree", () => {
  const values = fc.array(fc.integer({ min: -20, max: 20 }), { minLength: 1, maxLength: 12 });
  const index = fc.nat(11);

  it("answer every range like a direct loop, after any updates", () => {
    const kind = fc.constantFrom("sum", "min", "max");
    const updates = fc.array(fc.tuple(index, key), { maxLength: 6 });
    fc.assert(
      fc.property(values, kind, updates, index, index, (values, kind, updates, l, r) => {
        const model = [...values];
        for (const [i, x] of updates) if (i < model.length) model[i] = x;
        const log = [...updates.map(([i, x]) => op("update", i, x)), op("query", l, r)];
        const recorder = new TraceRecorder();
        const { a } = ds.segmentTree.run({ values, kind, log }, recorder);
        expect(a).toEqual(model);
        const part = model.slice(l, r + 1);
        const result = lastStep(recorder.finish()).result ?? "";
        if (l > r || r >= model.length) {
          expect(result).toBe("No answer");
          return;
        }
        const expected =
          kind === "sum" ? part.reduce((x, y) => x + y, 0) : Math[kind as "min" | "max"](...part);
        expect(result.split(" is ")[1]).toBe(String(expected));
      }),
    );
  });

  it("prefix and range sums follow additions", () => {
    const additions = fc.array(fc.tuple(fc.integer({ min: 1, max: 12 }), key), { maxLength: 6 });
    fc.assert(
      fc.property(values, additions, index, index, (values, additions, l, r) => {
        const model = [...values];
        for (const [i, x] of additions)
          if (i <= model.length) model[i - 1] = (model[i - 1] ?? 0) + x;
        const log = additions.map(([i, x]) => op("add", i, x));
        const answer = (last: Operation) => {
          const recorder = new TraceRecorder();
          ds.fenwickTree.run({ values, log: [...log, last] }, recorder);
          return lastStep(recorder.finish()).result ?? "";
        };
        fc.pre(l <= r && r < model.length);
        const sum = (list: number[]) => String(list.reduce((a, b) => a + b, 0));
        expect(answer(op("range", l + 1, r + 1)).split(" is ")[1]).toBe(sum(model.slice(l, r + 1)));
        expect(answer(op("prefix", r + 1)).split(" = ")[1]).toBe(sum(model.slice(0, r + 1)));
      }),
    );
  });
});

describe("red-black tree", () => {
  /** Checks order, parents, red rule and returns the number of black nodes on every path. */
  function blackHeight(node: RedBlackNode | null, low = -Infinity, high = Infinity): number {
    if (!node) return 1;
    expect(node.key).toBeGreaterThan(low);
    expect(node.key).toBeLessThan(high);
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      expect(child.parent).toBe(node);
      if (node.isRed) expect(child.isRed).toBe(false);
    }
    const left = blackHeight(node.left, low, node.key);
    expect(blackHeight(node.right, node.key, high)).toBe(left);
    return left + (node.isRed ? 0 : 1);
  }

  it("keeps its invariants and matches a set after any operations", () => {
    const small = fc.integer({ min: 0, max: 30 });
    const log = fc.array(
      fc.oneof(
        { weight: 3, arbitrary: small.map((k) => op("insert", k)) },
        { weight: 2, arbitrary: small.map((k) => op("delete", k)) },
      ),
      { maxLength: 80 },
    );
    fc.assert(
      fc.property(log, (log) => {
        const model = new Set<number>();
        for (const { op: name, args } of log) {
          const k = Number(args[0]);
          if (name === "delete") model.delete(k);
          else if (model.size < 24) model.add(k);
        }
        const { root } = ds.redBlackTree.run({ log }, silent);
        expect(root?.isRed ?? false).toBe(false);
        blackHeight(root);
        expect(redBlackKeys(root)).toEqual([...model].sort(ascending));
      }),
      { numRuns: 400 },
    );
  });
});
