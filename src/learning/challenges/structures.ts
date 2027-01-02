import { binaryHeap, binarySearchTree, unionFind } from "@/algorithms/data-structures";
import { silentRecorder } from "@/engine/recorder";
import type { Operation } from "@/types/input";
import { createRandom, randomInt } from "@/utils/random";
import { distinctNumbers, sampleUnions } from "../samples";
import { arrayFigure, numberList, numeric, type Challenge } from "./types";

const inserts = (values: readonly number[]): Operation[] =>
  values.map((v) => ({ op: "insert", args: [v] }));

export const STRUCTURE_CHALLENGES: readonly Challenge[] = [
  {
    id: "stack-or-queue",
    title: "Who comes out next?",
    category: "Data structures",
    difficulty: "Beginner",
    objective: "Tell the behavior of a stack and a queue apart.",
    related: ["stack", "queue"],
    create: (seed) => {
      const random = createRandom(seed);
      const isStack = seed % 2 === 1;
      const values = distinctNumbers(seed, 5, 1, 30);
      const store: number[] = [];
      const log: string[] = [];
      let next = 0;
      for (const kind of ["in", "in", "in", "out", "in", "out", "in"] as const) {
        if (kind === "in") {
          const value = values[next++] ?? 0;
          store.push(value);
          log.push(`${isStack ? "push" : "enqueue"} ${value}`);
        } else {
          if (isStack) store.pop();
          else store.shift();
          log.push(isStack ? "pop" : "dequeue");
        }
      }
      // One more removal, sometimes, so that the answer is not always the last value.
      if (random() < 0.5) {
        if (isStack) store.pop();
        else store.shift();
        log.push(isStack ? "pop" : "dequeue");
      }
      const answer = (isStack ? store.at(-1) : store[0]) ?? 0;
      const other = (isStack ? store[0] : store.at(-1)) ?? 0;
      return {
        views: [arrayFigure(log, "Operations")],
        statement: `These operations run on an empty ${isStack ? "stack" : "queue"}. Which value does the next ${isStack ? "pop" : "dequeue"} return?`,
        ...numeric(
          answer,
          other === answer
            ? {}
            : {
                [other]: `That would be the answer for a ${isStack ? "queue" : "stack"}.`,
              },
        ),
        hints: [
          isStack ? "A stack is last in, first out." : "A queue is first in, first out.",
          `After all operations, ${store.length} values are left.`,
          isStack
            ? "Keep a list and add and remove at the same end."
            : "Keep a list, add at the end and remove at the front.",
        ],
        explanation: `The ${isStack ? "stack" : "queue"} holds ${store.join(", ")}, and ${answer} is at the ${isStack ? "top" : "front"}.`,
      };
    },
  },
  {
    id: "tree-height",
    title: "Growing a tree",
    category: "Data structures",
    difficulty: "Intermediate",
    objective: "See how the order of insertion shapes a binary search tree.",
    related: ["binary-search-tree", "avl-tree"],
    create: (seed) => {
      const values = distinctNumbers(seed, 7, 1, 40);
      const { root } = binarySearchTree.run({ log: inserts(values) }, silentRecorder);
      interface Node {
        readonly left: Node | null;
        readonly right: Node | null;
      }
      const levels = (node: Node | null): number =>
        node ? 1 + Math.max(levels(node.left), levels(node.right)) : 0;
      const height = levels(root);
      const smaller = values.slice(1).filter((v) => v < (values[0] ?? 0));
      return {
        views: [arrayFigure(values, "Insertion order")],
        statement:
          "These keys are inserted into an empty binary search tree without rebalancing. How many levels does the tree have? The root is level 1.",
        ...numeric(height, {
          [height - 1]:
            "That is the number of edges on the longest path. The question asks for levels.",
        }),
        hints: [
          "The first key becomes the root and never moves.",
          `${values[0]} is the root. ${smaller.length > 0 ? `${smaller.join(", ")} go into its left subtree.` : "Nothing goes into its left subtree."}`,
          "Insert the keys one by one. Go left for smaller keys and right for larger ones.",
        ],
        explanation: `The tree has ${height} levels. With ${values.length} keys, the best possible is 3 and the worst is ${values.length}, which happens for sorted input.`,
      };
    },
  },
  {
    id: "heap-insert",
    title: "Up the heap",
    category: "Data structures",
    difficulty: "Intermediate",
    objective: "Insert into a binary heap stored in an array.",
    related: ["binary-heap"],
    create: (seed) => {
      const values = distinctNumbers(seed, 7, 5, 40);
      const before = binaryHeap.run(
        { order: "min", log: inserts(values.slice(0, 6)) },
        silentRecorder,
      ).items;
      const added = Math.min(...values) - randomInt(createRandom(seed), -6, 4);
      const value = before.includes(added) ? added - 20 : added;
      const key = Math.max(1, value);
      const log = [...inserts(values.slice(0, 6)), ...inserts([key])];
      const after = binaryHeap.run({ order: "min", log }, silentRecorder).items;
      return {
        views: [arrayFigure(before, "Min-heap")],
        statement: `${key} is inserted into this min-heap. What does the array look like afterward?`,
        ...numberList(after),
        hints: [
          "A new value starts at the end of the array and moves up while it is smaller than its parent.",
          `The new value starts at index 6. Its parent is at index 2 and holds ${before[2]}.`,
          "Swap with the parent if the new value is smaller. Then compare with the root at index 0.",
        ],
        explanation: `The heap becomes ${[...after].join(", ")}. Only values on the path to the root can move.`,
      };
    },
  },
  {
    id: "count-sets",
    title: "How many groups?",
    category: "Data structures",
    difficulty: "Beginner",
    objective: "Keep track of disjoint sets.",
    related: ["union-find", "kruskal"],
    create: (seed) => {
      const log = sampleUnions(seed, 8, 6);
      const { parent } = unionFind.run({ strategy: "rank", compress: true, log }, silentRecorder);
      const sets = [...parent].filter(([x, p]) => x === p).length;
      const unions = log.filter((o) => o.op === "union");
      return {
        views: [
          arrayFigure(
            unions.map((o) => `${o.args[0]} ∪ ${o.args[1]}`),
            "Unions",
          ),
        ],
        statement:
          "The elements 0 to 7 start as 8 separate sets. How many sets are left after these unions?",
        ...numeric(sets, {
          [8 - unions.length]:
            "Not every union merges two sets. Some elements were already together.",
        }),
        hints: [
          "A union lowers the number of sets by one, unless both elements are already in the same set.",
          "The first four unions pair up all elements, so 4 sets are left after them.",
          "For each later union, check whether its elements are already connected.",
        ],
        explanation: `${8 - sets} of the ${unions.length} unions merged two different sets, so ${sets} ${sets === 1 ? "set is" : "sets are"} left.`,
      };
    },
  },
  {
    id: "hash-collisions",
    title: "Crowded buckets",
    category: "Data structures",
    difficulty: "Beginner",
    objective: "Compute buckets and recognize collisions.",
    related: ["hash-table"],
    create: (seed) => {
      const keys = distinctNumbers(seed, 6, 10, 60);
      const buckets = 5;
      const counts = Array.from(
        { length: buckets },
        (_, b) => keys.filter((k) => k % buckets === b).length,
      );
      const largest = Math.max(...counts);
      return {
        views: [arrayFigure(keys, "Keys")],
        statement: `A hash table has ${buckets} buckets and puts the key k into bucket k mod ${buckets}. How many keys are in the fullest bucket?`,
        ...numeric(largest),
        hints: [
          `Keys with the same remainder after division by ${buckets} share a bucket.`,
          `${keys[0]} mod ${buckets} is ${(keys[0] ?? 0) % buckets}.`,
          "Compute the remainder of every key and count how often each one appears.",
        ],
        explanation: `The buckets hold ${counts.join(", ")} keys. Long buckets make lookups slow, which is why tables grow when they fill up.`,
      };
    },
  },
];
