/** Manual runs on arrays, tables and disjoint sets. */
import type { ArrayView, TableView, Tone, TreeView, View } from "@/types/view";
import { sampleItems, sampleNumbers, sampleValues, sampleWord } from "../samples";
import { createRandom, randomInt, shuffle } from "@/utils/random";
import { finished, type Exercise, type Position } from "./types";

// Binary search

function binarySearchRun(values: readonly number[], target: number): Position {
  const view = (left: number, right: number, mid?: number): ArrayView => ({
    kind: "array",
    title: "Array",
    slot: "stage",
    cells: values.map((value, i) => ({
      value,
      tone: i === mid ? "current" : i < left || i > right ? "off" : "idle",
    })),
    pointers: [
      ...(left <= right ? [{ name: "left", index: left }] : []),
      ...(left <= right ? [{ name: "right", index: right }] : []),
      ...(mid !== undefined ? [{ name: "mid", index: mid }] : []),
    ],
  });
  const progress = (left: number, right: number) => 1 - (right - left + 1) / values.length;
  const choose = (left: number, right: number): Position => {
    const views = [view(left, right)];
    if (left > right) return finished({ views }, `${target} is not in the array`);
    const low = Math.floor((left + right) / 2);
    const high = Math.ceil((left + right) / 2);
    const accepts = [...new Set([low, high])].map(String);
    return {
      views,
      prompt: `The target is ${target}. Which index is checked next?`,
      options: values.map((v, i) => ({ value: String(i), label: `Index ${i}: ${v}` })),
      accepts,
      explain: (x) =>
        `Index ${x} is in the middle of the range from ${left} to ${right}.${accepts.length > 1 ? ` The range has an even length, so index ${x === accepts[0] ? high : low} is a middle as well.` : ""}`,
      reject: (x) =>
        Number(x) < left || Number(x) > right
          ? `Index ${x} has already been ruled out.`
          : `Index ${x} is inside the range but not in the middle, so a wrong guess would leave more than half of it.`,
      hints: [
        "Checking the middle removes half of the range, whatever the result is.",
        `The range goes from index ${left} to index ${right}.`,
        `Compute (${left} + ${right}) / 2.`,
      ],
      next: (x) => compare(left, right, Number(x)),
      progress: progress(left, right),
      result: null,
    };
  };
  const compare = (left: number, right: number, mid: number): Position => {
    const value = values[mid] ?? 0;
    const correct = value === target ? "found" : value < target ? "right" : "left";
    return {
      views: [view(left, right, mid)],
      prompt: `Index ${mid} holds ${value}, and the target is ${target}. Where does the search continue?`,
      options: [
        { value: "left", label: "In the left part" },
        { value: "right", label: "In the right part" },
        { value: "found", label: "Nowhere, the target is found" },
      ],
      accepts: [correct],
      explain: () =>
        correct === "found"
          ? `${value} is the target.`
          : `${value} is ${correct === "right" ? "smaller" : "larger"} than ${target}, so the ${correct === "right" ? "left" : "right"} part cannot contain it.`,
      reject: () =>
        value === target
          ? `${value} is already the target.`
          : `Compare ${value} with ${target}. The array is sorted in ascending order.`,
      hints: [
        "The array is sorted, so one comparison says on which side the target must be.",
        `${value} is ${value < target ? "smaller than" : value > target ? "larger than" : "equal to"} ${target}.`,
        value === target
          ? "The search is over."
          : `Keep the side with the ${value < target ? "larger" : "smaller"} values.`,
      ],
      next: () =>
        correct === "found"
          ? finished({ views: [view(left, right, mid)] }, `Found ${target} at index ${mid}`)
          : correct === "right"
            ? choose(mid + 1, right)
            : choose(left, mid - 1),
      progress: progress(left, right),
      result: null,
    };
  };
  return choose(0, values.length - 1);
}

// Insertion sort

function insertionRun(values: readonly number[]): Position {
  /** `gap` is where the key would go if it were inserted now. */
  const at = (array: readonly number[], i: number, gap: number): Position => {
    if (i >= array.length) {
      const view = cells(array, () => "done");
      return finished({ views: [view] }, `Sorted: ${array.join(", ")}`);
    }
    const key = array[gap] ?? 0;
    const before = array[gap - 1];
    const mustShift = before !== undefined && before > key;
    const swapped = [...array];
    if (before !== undefined) {
      swapped[gap] = before;
      swapped[gap - 1] = key;
    }
    return {
      views: [
        cells(
          array,
          (j) => (j === gap ? "current" : j === gap - 1 ? "compare" : j <= i ? "done" : "idle"),
          [{ name: "key", index: gap }],
        ),
      ],
      prompt: `The key is ${key}. ${before === undefined ? "Nothing is left of it." : `The value to its left is ${before}.`} What happens next?`,
      options: [
        ...(before === undefined
          ? []
          : [{ value: "shift", label: `Move ${before} one position to the right` }]),
        { value: "insert", label: `Insert ${key} here, at index ${gap}` },
      ],
      accepts: [mustShift ? "shift" : "insert"],
      explain: (x) =>
        x === "shift"
          ? `${before} is larger than ${key}, so it makes room.`
          : `${before === undefined ? `${key} is smaller than everything before it` : `${before} is not larger than ${key}`}, so the first ${i + 1} values are sorted.`,
      reject: (x) =>
        x === "insert"
          ? `${before} is larger than ${key}, so inserting here would leave them out of order.`
          : before === key
            ? "Both are equal. Moving an equal value would change their original order, and insertion sort is stable."
            : `${before} is smaller than ${key} and has to stay left of it.`,
      hints: [
        "Values that are larger than the key move right until the key fits.",
        before === undefined
          ? "The key has reached the beginning of the array."
          : `Compare ${before} with the key ${key}.`,
        mustShift
          ? "The value on the left is larger, so it moves."
          : "Nothing larger is left of the key.",
      ],
      next: (x) => (x === "shift" ? at(swapped, i, gap - 1) : at(array, i + 1, i + 1)),
      progress: (i - 1) / (array.length - 1),
      result: null,
    };
  };
  return at(values, 1, 1);
}
const cells = (
  values: readonly number[],
  tone: (i: number) => Tone,
  pointers: ArrayView["pointers"] = [],
): ArrayView => ({
  kind: "array",
  title: "Array",
  slot: "stage",
  bars: true,
  cells: values.map((value, i) => ({ value, tone: tone(i) })),
  pointers,
});

// Tables

interface TableTask {
  readonly title: string;
  readonly corner: string;
  readonly rows: readonly string[];
  readonly columns: readonly string[];
  /** Number of columns that are given, besides the first row. */
  readonly givenColumns: 0 | 1;
  readonly value: (get: Get, r: number, c: number) => number;
  readonly about: (
    get: Get,
    r: number,
    c: number,
  ) => {
    readonly explain: string;
    readonly concept: string;
    readonly state: string;
    readonly operation: string;
  };
  readonly conclude: (get: Get) => string;
}
type Get = (r: number, c: number) => number;

function tableRun(task: TableTask): Position {
  const { rows, columns } = task;
  const at = (table: readonly (readonly (number | null)[])[], r: number, c: number): Position => {
    const get: Get = (i, j) => table[i]?.[j] ?? 0;
    const isDone = r >= rows.length;
    const about = isDone ? null : task.about(get, r, c);
    const view: TableView = {
      kind: "table",
      title: task.title,
      slot: "stage",
      corner: task.corner,
      columns,
      rows: rows.map((label, i) => ({
        label,
        cells: columns.map((_, j) => {
          const value = table[i]?.[j];
          const tone: Tone | undefined = i === r && j === c ? "current" : undefined;
          return { value: value == null ? null : String(value), ...(tone && { tone }) };
        }),
      })),
    };
    if (!about) return finished({ views: [view] }, task.conclude(get));
    const value = task.value(get, r, c);
    const first = task.givenColumns;
    const total = (rows.length - 1) * (columns.length - first);
    return {
      views: [view],
      prompt: `Which value goes into row ${rows[r]}, column ${columns[c]}?`,
      options: null,
      accepts: [String(value)],
      explain: () => about.explain,
      reject: (x) => `${x} does not follow from the cells before it. ${about.concept}`,
      hints: [about.concept, about.state, about.operation],
      next: () => {
        const next = table.map((row, i) =>
          i === r ? row.map((v, j) => (j === c ? value : v)) : row,
        );
        return c + 1 < columns.length ? at(next, r, c + 1) : at(next, r + 1, first);
      },
      progress: ((r - 1) * (columns.length - first) + (c - first)) / total,
      result: null,
    };
  };
  const initial = rows.map((_, r) =>
    columns.map((_, c) => (r === 0 || c < task.givenColumns ? 0 : null)),
  );
  return at(initial, 1, task.givenColumns);
}

function knapsackRun(
  items: readonly { readonly weight: number; readonly value: number }[],
  capacity: number,
): Position {
  const item = (r: number) => items[r - 1] ?? { weight: 1, value: 0 };
  const take = (get: Get, r: number, c: number) =>
    item(r).weight <= c ? item(r).value + get(r - 1, c - item(r).weight) : -Infinity;
  return tableRun({
    title: "Largest value",
    corner: "Item \\ capacity",
    rows: ["0 (none)", ...items.map((x, i) => `${i + 1} (weight ${x.weight}, value ${x.value})`)],
    columns: Array.from({ length: capacity + 1 }, (_, w) => String(w)),
    givenColumns: 0,
    value: (get, r, c) => Math.max(get(r - 1, c), take(get, r, c)),
    about: (get, r, c) => {
      const { weight, value } = item(r);
      const without = get(r - 1, c);
      const fits = weight <= c;
      const rest = fits ? get(r - 1, c - weight) : 0;
      return {
        explain: fits
          ? `Without item ${r} the value is ${without}. With it, the value is ${value} + ${rest} = ${value + rest}. The larger one counts.`
          : `Item ${r} weighs ${weight} and does not fit into ${c}, so the value above is copied.`,
        concept:
          "Each cell is the better of two choices: leave the item, or take it and fill the rest.",
        state: fits
          ? `Item ${r} fits. Without it, the cell above holds ${without}. With it, capacity ${c - weight} remains in the row above.`
          : `Item ${r} weighs ${weight}, and the capacity is ${c}.`,
        operation: fits
          ? `Compare ${without} with ${value} + ${rest}.`
          : "It does not fit, so copy the value from the cell above.",
      };
    },
    conclude: (get) => `The largest value is ${get(items.length, capacity)}`,
  });
}

function lcsRun(a: string, b: string): Position {
  return tableRun({
    title: "Length of the longest common subsequence",
    corner: "A \\ B",
    rows: ["∅", ...[...a].map((x, i) => `${i + 1}: ${x}`)],
    columns: ["∅", ...[...b].map((x, i) => `${i + 1}: ${x}`)],
    givenColumns: 1,
    value: (get, r, c) =>
      a[r - 1] === b[c - 1] ? get(r - 1, c - 1) + 1 : Math.max(get(r - 1, c), get(r, c - 1)),
    about: (get, r, c) => {
      const [x, y] = [a[r - 1] ?? "", b[c - 1] ?? ""];
      const isMatch = x === y;
      const [diagonal, up, left] = [get(r - 1, c - 1), get(r - 1, c), get(r, c - 1)];
      return {
        explain: isMatch
          ? `Both letters are ${x}, so the diagonal value ${diagonal} grows by 1.`
          : `${x} and ${y} differ, so the larger of ${up} above and ${left} on the left is kept.`,
        concept:
          "Equal letters extend the best result without both of them. Different letters mean that one of them is left out.",
        state: isMatch
          ? `Both letters are ${x}. The diagonal cell holds ${diagonal}.`
          : `The letters are ${x} and ${y}. The cell above holds ${up}, and the cell on the left holds ${left}.`,
        operation: isMatch ? `Add 1 to ${diagonal}.` : `Take the larger of ${up} and ${left}.`,
      };
    },
    conclude: (get) => `The longest common subsequence has length ${get(a.length, b.length)}`,
  });
}

// Union-Find

function unionRun(elements: number, pairs: readonly (readonly [number, number])[]): Position {
  interface State {
    readonly parent: readonly number[];
    readonly rank: readonly number[];
  }
  const all = Array.from({ length: elements }, (_, i) => i);
  const find = ({ parent }: State, x: number) => {
    let root = x;
    while ((parent[root] ?? root) !== root) root = parent[root] ?? root;
    return root;
  };
  const figure = (state: State, marks: readonly number[] = []) => {
    const tree: TreeView = {
      kind: "tree",
      title: "Forest",
      slot: "stage",
      pointsUp: true,
      roots: all.filter((x) => state.parent[x] === x).map(String),
      nodes: all.map((x) => ({
        id: String(x),
        label: String(x),
        tone: marks.includes(x) ? "current" : "idle",
        children: all.filter((y) => y !== x && state.parent[y] === x).map(String),
        ...(state.parent[x] === x && { note: `rank ${state.rank[x]}` }),
      })),
    };
    return { views: [tree] as View[] };
  };
  const total = pairs.length * 3;
  const numbers = all.map((x) => ({ value: String(x), label: String(x) }));

  const representative = (state: State, step: number, side: 0 | 1): Position => {
    const pair = pairs[step];
    if (!pair) {
      const sets = all.filter((x) => state.parent[x] === x).length;
      return finished(figure(state), `${sets} ${sets === 1 ? "set remains" : "sets remain"}`);
    }
    const x = pair[side];
    const root = find(state, x);
    return {
      ...figure(state, [x]),
      prompt: `Union(${pair[0]}, ${pair[1]}). What is the representative of ${x}?`,
      options: numbers,
      accepts: [String(root)],
      explain: () =>
        root === x
          ? `${x} is its own parent, so it is a root.`
          : `The path from ${x} ends at the root ${root}.`,
      reject: (given) =>
        Number(given) === state.parent[x]
          ? `${given} is the parent of ${x}, but it is not a root. Keep going up.`
          : `The path from ${x} does not end at ${given}.`,
      hints: [
        "The representative is the root of the tree that contains the element.",
        `Start at ${x} and follow the links upward.`,
        "Stop at the element without a link to another one.",
      ],
      next: () => (side === 0 ? representative(state, step, 1) : link(state, step)),
      progress: (step * 3 + side) / total,
      result: null,
    };
  };
  const link = (state: State, step: number): Position => {
    const [x, y] = pairs[step] ?? [0, 0];
    const [a, b] = [find(state, x), find(state, y)];
    const [ra, rb] = [state.rank[a] ?? 0, state.rank[b] ?? 0];
    const under = (child: number, root: number) => `${child}>${root}`;
    const accepts =
      a === b
        ? ["same"]
        : ra === rb
          ? [under(b, a), under(a, b)]
          : [ra < rb ? under(a, b) : under(b, a)];
    return {
      ...figure(state, [a, b]),
      prompt:
        a === b
          ? `Union(${x}, ${y}). Both have the representative ${a}. What happens?`
          : `Union(${x}, ${y}). The roots are ${a} with rank ${ra} and ${b} with rank ${rb}. What happens?`,
      options: [
        ...(a === b
          ? [{ value: "new", label: `Attach ${x} to ${y}` }]
          : [
              { value: under(a, b), label: `Attach ${a} to ${b}` },
              { value: under(b, a), label: `Attach ${b} to ${a}` },
            ]),
        { value: "same", label: "Nothing, they are in the same set" },
      ],
      accepts,
      explain: (given) =>
        given === "same"
          ? "Equal representatives mean that both are already in the same set."
          : ra === rb
            ? "Both ranks are equal, so either root could stay. The rank of the one that stays grows by 1."
            : "The root with the smaller rank goes below the other one, so the height does not grow.",
      reject: (given) =>
        given === "same"
          ? `${a} and ${b} are different roots, so these are two sets.`
          : a === b
            ? "Both are already in the same tree. Another link would be wrong."
            : "That would put the root with the larger rank below the other one and make the tree higher.",
      hints: [
        "Union by rank keeps the trees flat: the lower tree goes below the higher one.",
        a === b ? `Both representatives are ${a}.` : `The ranks are ${ra} and ${rb}.`,
        a === b
          ? "With equal representatives there is nothing to merge."
          : "Attach the root with the smaller rank. With equal ranks, choose either one.",
      ],
      next: (given) => {
        if (given === "same") return representative(state, step + 1, 0);
        const [child = 0, root = 0] = given.split(">").map(Number);
        return representative(
          {
            parent: state.parent.map((p, i) => (i === child ? root : p)),
            rank: state.rank.map((r, i) => (i === root && ra === rb ? r + 1 : r)),
          },
          step + 1,
          0,
        );
      },
      progress: (step * 3 + 2) / total,
      result: null,
    };
  };
  return representative({ parent: all, rank: all.map(() => 0) }, 0, 0);
}

export const OTHER_EXERCISES: readonly Exercise[] = [
  {
    id: "binary-search",
    task: "Find the target by halving the range. Both middle positions of an even range are accepted.",
    start: (seed) => {
      const sample = sampleValues("binary-search", seed);
      return binarySearchRun(sample?.values as number[], sample?.target as number);
    },
  },
  {
    id: "insertion-sort",
    task: "Insert one value after the other into the sorted part on the left.",
    start: (seed) => insertionRun(sampleNumbers(seed, 6, 1, 20)),
  },
  {
    id: "knapsack",
    task: "Fill in the table row by row. The first row is given.",
    start: (seed) => knapsackRun(sampleItems(seed, 3, 3), 5),
  },
  {
    id: "longest-common-subsequence",
    task: "Fill in the table row by row. The first row and column are given.",
    start: (seed) => lcsRun(sampleWord(seed, 4), sampleWord(seed + 1000, 4)),
  },
  {
    id: "union-find",
    task: "Merge sets with union by rank, without path compression.",
    start: (seed) => {
      const random = createRandom(seed);
      const order = shuffle([0, 1, 2, 3, 4, 5], random);
      const [a = 0, b = 1, c = 2, d = 3, e = 4] = order;
      const any = () => order[randomInt(random, 0, 5)] ?? 0;
      const last = any();
      const other = order.find((x) => x !== last && x !== a) ?? b;
      return unionRun(6, [
        [a, b],
        [c, d],
        [b, c],
        [e, d],
        [last, other],
      ]);
    },
  },
];
