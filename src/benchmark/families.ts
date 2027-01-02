/**
 * What can be benchmarked. A family is a problem with its data and the algorithms that
 * solve it. To add an algorithm, write a core in `raw/` and list it here.
 */
import { getEntry, type AlgorithmId } from "@/algorithms/catalog";
import * as data from "./datasets";
import * as dynamic from "./raw/dynamic";
import * as graph from "./raw/graph";
import * as search from "./raw/searches";
import * as sorts from "./raw/sorts";
import * as strings from "./raw/strings";
import { disjointSets } from "./raw/union-find";
import { defineFamily, type Core, type Dimensions, type Family } from "./types";

const log2 = (n: number) => Math.log2(Math.max(2, n));

function core<D>(
  entry: AlgorithmId,
  run: Core<D>["run"],
  growth: Core<D>["growth"],
  label: string | ((distribution: string) => string),
  extra: Partial<Core<D>> = {},
): Core<D> {
  const { name, time, space } = getEntry(entry);
  return {
    id: entry,
    name,
    entry,
    time,
    space,
    run,
    growth,
    growthLabel: typeof label === "string" ? () => label : label,
    ...extra,
  };
}

const n = (d: Dimensions) => d.n ?? 0;
const square = (d: Dimensions) => n(d) ** 2;
const nLogN = (d: Dimensions) => n(d) * log2(n(d));
const SORTED = ["sorted", "identical"];

/** Distributions that make a pivot rule quadratic, because nearly everything ends on one side. */
const BAD_PIVOT: Record<sorts.Pivot, readonly string[]> = {
  first: ["sorted", "reversed", "identical"],
  last: ["sorted", "reversed", "identical"],
  median: ["identical", "median-worst"],
  random: ["identical"],
};
const quick = (pivot: sorts.Pivot, name: string) => {
  const isBad = (distribution: string) => BAD_PIVOT[pivot].includes(distribution);
  return core<sorts.Numbers>(
    "quick-sort",
    sorts.quick(pivot),
    (d, distribution) => (isBad(distribution) ? square(d) : nLogN(d)),
    (distribution) => (isBad(distribution) ? "n²" : "n log n"),
    { id: `quick-${pivot}`, name: `Quick Sort, ${name}` },
  );
};

const arrayText = (values: ArrayLike<number>, shown = 24) =>
  Array.from({ length: Math.min(values.length, shown) }, (_, i) => values[i]).join(", ") +
  (values.length > shown ? ", …" : "");

const sorting = defineFamily<sorts.Numbers>({
  id: "sorting",
  name: "Sorting",
  category: "Sorting",
  sizeName: "Values",
  size: { min: 10, max: 200_000 },
  quick: { from: 500, to: 3000 },
  distributions: data.ARRAY_DISTRIBUTIONS,
  metrics: ["comparisons", "swaps", "writes", "depth", "memory"],
  cores: [
    core("merge-sort", sorts.merge, nLogN, "n log n"),
    quick("last", "last pivot"),
    quick("median", "median of three"),
    core("heap-sort", sorts.heap, nLogN, "n log n"),
    core(
      "insertion-sort",
      sorts.insertion,
      (d, x) => (SORTED.includes(x) ? n(d) : square(d)),
      (x) => (SORTED.includes(x) ? "n" : "n²"),
    ),
    core(
      "bubble-sort",
      sorts.bubble,
      (d, x) => (SORTED.includes(x) ? n(d) : square(d)),
      (x) => (SORTED.includes(x) ? "n" : "n²"),
    ),
    core("selection-sort", sorts.selection, square, "n²"),
    core("counting-sort", sorts.counting, n, "n + range", {
      unsupported: {
        "large-range": "Counting sort would need about a billion counters for this range.",
      },
    }),
    core("radix-sort", sorts.radix, n, "digits · n"),
    quick("first", "first pivot"),
    quick("random", "random pivot"),
  ],
  generate: data.generateNumbers,
  copy: (values) => values.slice(),
  dimensions: (values) => ({ n: values.length }),
  expect: (size) => ({ n: size }),
  digest: (output, values) => {
    const sorted = output as sorts.Numbers;
    const expected = values.slice().sort();
    return sorted.length === expected.length && sorted.every((v, i) => v === expected[i])
      ? "sorted"
      : "wrong order";
  },
  preview: (values) => arrayText(values),
});

const searching = defineFamily<search.SearchData>({
  id: "searching",
  name: "Searching a sorted array",
  category: "Searching",
  sizeName: "Values",
  size: { min: 10, max: 1_000_000 },
  quick: { from: 1000, to: 100_000 },
  distributions: data.SEARCH_DISTRIBUTIONS,
  metrics: ["comparisons"],
  cores: [
    core("linear-search", search.linear, n, "n"),
    core("binary-search", search.binary, (d) => log2(n(d)), "log n"),
    core("jump-search", search.jump, (d) => Math.sqrt(n(d)), "√n"),
    core("lower-bound", search.bound(true), (d) => log2(n(d)), "log n"),
    core("upper-bound", search.bound(false), (d) => log2(n(d)), "log n"),
  ],
  generate: data.generateSearch,
  copy: (d) => d,
  dimensions: (d) => ({ n: d.values.length }),
  expect: (size) => ({ n: size }),
  digest: (output, { values, target }, id) => {
    const at = output as number;
    if (id === "lower-bound" || id === "upper-bound") {
      const isLower = id === "lower-bound";
      const before =
        at === 0 || (isLower ? (values[at - 1] ?? 0) < target : (values[at - 1] ?? 0) <= target);
      const after =
        at === values.length ||
        (isLower ? (values[at] ?? 0) >= target : (values[at] ?? 0) > target);
      return before && after ? "correct" : "wrong bound";
    }
    const exists = values.includes(target);
    return (at === -1 ? !exists : values[at] === target) ? "correct" : "wrong index";
  },
  preview: (d) => `Target ${d.target} in ${arrayText(d.values)}`,
  note: "One search is too short to time on its own, so many identical searches are timed together and divided by their number.",
});

const V = (d: Dimensions) => d.V ?? 0;
const E = (d: Dimensions) => d.E ?? 0;
const linearGraph = (d: Dimensions) => V(d) + E(d);
const graphDimensions = (g: graph.RawGraph) => ({ V: g.n, E: g.from.length });
const graphPreview = (g: graph.RawGraph) =>
  `${g.n} vertices, ${g.from.length} edges: ${Array.from(
    { length: Math.min(12, g.from.length) },
    (_, e) => `${g.from[e]}${g.directed ? "→" : "–"}${g.to[e]} (${g.weight[e]})`,
  ).join(", ")}${g.from.length > 12 ? ", …" : ""}`;

function graphFamily(
  directed: boolean,
  rest: Omit<
    Family<graph.RawGraph>,
    | "category"
    | "sizeName"
    | "generate"
    | "copy"
    | "dimensions"
    | "expect"
    | "preview"
    | "hasDensity"
  >,
): Family {
  return defineFamily<graph.RawGraph>({
    category: "Graph algorithms",
    sizeName: "Vertices",
    hasDensity: true,
    generate: (size, options) => data.generateGraph(size, options, directed),
    copy: (g) => g,
    dimensions: graphDimensions,
    expect: (size, o) => ({
      V: size,
      E: data.edgeCount(size, o.density, directed, o.distribution),
    }),
    preview: graphPreview,
    ...rest,
  });
}
const withHeap = (d: Dimensions) => linearGraph(d) * log2(V(d));
const finite = (values: ArrayLike<number>) => {
  let sum = 0;
  let reached = 0;
  for (let i = 0; i < values.length; i++) {
    const x = values[i] ?? 0;
    if (Number.isFinite(x)) {
      sum += x;
      reached++;
    }
  }
  return `${reached} reached, distances add up to ${sum}`;
};

const traversal = graphFamily(false, {
  id: "traversal",
  name: "Graph traversal",
  size: { min: 5, max: 5000 },
  quick: { from: 200, to: 1000 },
  distributions: data.TRAVERSAL_DISTRIBUTIONS,
  metrics: ["visits", "edges", "peak"],
  cores: [
    core("bfs", graph.bfs, linearGraph, "V + E"),
    core("dfs", graph.dfs, linearGraph, "V + E"),
  ],
  digest: (output) => {
    const { order } = output as { order: Int32Array };
    return `${new Set(order).size} vertices`;
  },
});

const NEGATIVE = "It cannot handle negative edges.";
const paths = graphFamily(true, {
  id: "shortest-paths",
  name: "Shortest paths",
  size: { min: 5, max: 3000 },
  quick: { from: 100, to: 600 },
  distributions: data.PATH_DISTRIBUTIONS,
  metrics: ["edges", "updates", "pushes", "peak"],
  cores: [
    core("dijkstra", graph.dijkstra, withHeap, "(V + E) log V", {
      unsupported: { negative: NEGATIVE },
    }),
    // It stops early on random graphs, so its growth here is far below the worst case.
    core("bellman-ford", graph.bellmanFord, (d) => V(d) * E(d), "V · E"),
    core("zero-one-bfs", graph.zeroOneBfs, linearGraph, "V + E", {
      unsupported: Object.fromEntries(
        ["weighted", "negative", "disconnected", "dag"].map((id) => [
          id,
          "It needs weights that are all 0 or 1.",
        ]),
      ),
    }),
    core(
      "bfs",
      (g: graph.RawGraph, ops) => {
        const { dist } = graph.bfs(g, ops);
        return { dist: Float64Array.from(dist, (x) => (x === -1 ? Infinity : x)) };
      },
      linearGraph,
      "V + E",
      {
        unsupported: Object.fromEntries(
          ["weighted", "zero-one", "negative", "disconnected", "dag"].map((id) => [
            id,
            "It counts edges, so it finds shortest paths only when all weights are equal.",
          ]),
        ),
      },
    ),
  ],
  digest: (output) => finite((output as { dist: Float64Array }).dist),
});

const trees = graphFamily(false, {
  id: "spanning-trees",
  name: "Minimum spanning trees",
  size: { min: 5, max: 3000 },
  quick: { from: 100, to: 600 },
  distributions: data.TREE_DISTRIBUTIONS,
  metrics: ["edges", "pushes", "peak", "comparisons"],
  cores: [
    core("prim", graph.prim, (d) => linearGraph(d) * log2(E(d)), "(V + E) log E"),
    core("kruskal", graph.kruskal, (d) => E(d) * log2(E(d)) + V(d), "E log E"),
  ],
  digest: (output) => {
    const { total, edges } = output as { total: number; edges: number };
    return `${edges} edges, total weight ${total}`;
  },
});

const components = graphFamily(true, {
  id: "strong-components",
  name: "Strongly connected components",
  size: { min: 5, max: 3000 },
  quick: { from: 200, to: 1000 },
  distributions: data.DIRECTED_DISTRIBUTIONS,
  metrics: ["visits", "edges", "peak"],
  cores: [
    core("kosaraju", graph.kosaraju, linearGraph, "V + E"),
    core("tarjan", graph.tarjan, linearGraph, "V + E"),
  ],
  digest: (output) => {
    const { component, components: count } = output as {
      component: Int32Array;
      components: number;
    };
    // Numbers differ between algorithms. The smallest member names a component the same way.
    const first = new Map<number, number>();
    component.forEach((c, v) => {
      if (!first.has(c)) first.set(c, v);
    });
    let hash = 7;
    for (const c of component) hash = (Math.imul(hash, 31) + (first.get(c) ?? 0)) | 0;
    return `${count} components, ${hash}`;
  },
});

const allPairs = graphFamily(true, {
  id: "all-pairs",
  name: "All shortest paths",
  size: { min: 5, max: 400 },
  quick: { from: 20, to: 100 },
  distributions: data.PATH_DISTRIBUTIONS.filter((d) => d.id !== "zero-one" && d.id !== "unit"),
  metrics: ["comparisons", "edges", "updates", "memory"],
  cores: [
    core("floyd-warshall", graph.floydWarshall, (d) => V(d) ** 3, "V³"),
    core("dijkstra", graph.repeatedDijkstra, (d) => V(d) * withHeap(d), "V (V + E) log V", {
      name: "Dijkstra from every vertex",
      time: "O(V (V + E) log V)",
      space: "O(V²)",
      unsupported: { negative: NEGATIVE },
    }),
  ],
  digest: (output) => finite((output as { matrix: Float64Array }).matrix),
});

const cells = (d: Dimensions) => d.cells ?? 0;
const grid = defineFamily<graph.RawGrid>({
  id: "grid-paths",
  name: "Pathfinding on a grid",
  category: "Graph algorithms",
  sizeName: "Rows and columns",
  size: { min: 5, max: 400 },
  quick: { from: 20, to: 120 },
  distributions: data.GRID_DISTRIBUTIONS,
  metrics: ["visits", "edges", "pushes", "peak"],
  cores: [
    core(
      "dijkstra",
      graph.gridSearch(false),
      (d) => cells(d) * log2(cells(d)),
      "cells · log cells",
      {
        name: "Dijkstra's Algorithm",
      },
    ),
    core("a-star", graph.gridSearch(true), (d) => cells(d) * log2(cells(d)), "cells · log cells", {
      name: "A*, Manhattan distance",
    }),
  ],
  generate: data.generateGrid,
  copy: (d) => d,
  dimensions: (d) => ({ rows: d.rows, columns: d.columns, cells: d.rows * d.columns }),
  expect: (size) => ({ rows: size, columns: size, cells: size * size }),
  digest: (output) => `Path of ${(output as { cost: number }).cost}`,
  preview: (d) =>
    Array.from({ length: Math.min(d.rows, 12) }, (_, r) =>
      Array.from({ length: Math.min(d.columns, 40) }, (_, c) => {
        const at = r * d.columns + c;
        return at === d.start ? "S" : at === d.goal ? "T" : d.walls[at] ? "#" : ".";
      }).join(""),
    ).join("\n"),
});

const fib = (
  id: string,
  name: string,
  run: (size: number, ops: Parameters<Core<number>["run"]>[1]) => number,
  extra: Partial<Core<number>> = {},
) => core<number>("fibonacci", run, n, "n", { id, name, time: "O(n)", space: "O(n)", ...extra });
const fibonacci = defineFamily<number>({
  id: "fibonacci",
  name: "Fibonacci numbers",
  category: "Dynamic programming",
  sizeName: "n",
  size: { min: 1, max: 1000 },
  quick: { from: 5, to: 25 },
  distributions: [{ id: "number", label: "F(n)", help: "The input is n itself." }],
  metrics: ["calls", "hits", "cells", "depth", "memory"],
  cores: [
    fib("naive", "Naive recursion", dynamic.fibonacciNaive, {
      time: "O(2ⁿ)",
      growth: (d) => 1.618 ** n(d),
      growthLabel: () => "1.618ⁿ",
      maxSize: 32,
    }),
    fib("memo", "Memoization", dynamic.fibonacciMemo),
    fib("table", "Tabulation", dynamic.fibonacciTable),
    fib("rolling", "Space-optimized", dynamic.fibonacciRolling, { space: "O(1)" }),
  ],
  generate: (size) => size,
  copy: (d) => d,
  dimensions: (d) => ({ n: d }),
  expect: (size) => ({ n: size }),
  digest: (output) => String(output),
  preview: (d) => `n = ${d}`,
  note: "Naive recursion is limited to n = 32, because its number of calls grows exponentially. Above n = 78 the values no longer fit exactly into a JavaScript number. All methods round in the same way.",
});

const table = (d: Dimensions) => (d.m ?? 0) * (d.n ?? 0);
const lcsCore = (
  id: string,
  name: string,
  run: Core<dynamic.TextPair>["run"],
  space: string,
  extra: Partial<Core<dynamic.TextPair>> = {},
) => core("longest-common-subsequence", run, table, "m · n", { id, name, space, ...extra });
const lcs = defineFamily<dynamic.TextPair>({
  id: "lcs",
  name: "Longest common subsequence",
  category: "Dynamic programming",
  sizeName: "Length of each text",
  size: { min: 5, max: 3000 },
  quick: { from: 100, to: 600 },
  distributions: data.TEXT_DISTRIBUTIONS,
  metrics: ["cells", "calls", "hits", "depth", "memory"],
  cores: [
    lcsCore("lcs-table", "Full table", dynamic.lcsTable, "O(m · n)"),
    lcsCore("lcs-row", "One row", dynamic.lcsRow, "O(n)"),
    lcsCore("lcs-memo", "Memoization", dynamic.lcsMemo, "O(m · n)", { maxSize: 1500 }),
  ],
  generate: data.generateTexts,
  copy: (d) => d,
  dimensions: (d) => ({ m: d.a.length, n: d.b.length }),
  expect: (size) => ({ m: size, n: size }),
  digest: (output) => String(output),
  preview: (d) => `${d.a.slice(0, 60)}\n${d.b.slice(0, 60)}`,
  note: "Memoization is limited to texts of 1500 letters, because its recursion can be as deep as both texts together.",
});

const packing = (d: Dimensions) => (d.items ?? 0) * (d.W ?? 0);
const knapsack = defineFamily<dynamic.Items>({
  id: "knapsack",
  name: "0/1 knapsack",
  category: "Dynamic programming",
  sizeName: "Items",
  size: { min: 5, max: 1000 },
  quick: { from: 20, to: 150 },
  distributions: data.ITEM_DISTRIBUTIONS,
  metrics: ["cells", "memory"],
  cores: [
    core("knapsack", dynamic.knapsackTable, packing, "items · W", {
      id: "knapsack-table",
      name: "Full table",
    }),
    core("knapsack", dynamic.knapsackRow, packing, "items · W", {
      id: "knapsack-row",
      name: "One row",
      space: "O(W)",
    }),
  ],
  generate: data.generateItems,
  copy: (d) => d,
  dimensions: (d) => ({ items: d.weight.length, W: d.capacity }),
  expect: (size) => ({ items: size, W: size * data.KNAPSACK_CAPACITY_PER_ITEM }),
  digest: (output) => String(output),
  preview: (d) =>
    `Capacity ${d.capacity}. Weights ${arrayText(d.weight, 12)}. Values ${arrayText(d.value, 12)}`,
  note: `The capacity is ${data.KNAPSACK_CAPACITY_PER_ITEM} times the number of items, so both dimensions of the table grow together.`,
});

const unionCore = (
  id: string,
  name: string,
  useRank: boolean,
  compress: boolean,
  time: string,
  growth: Core<unknown>["growth"],
  label: string | ((distribution: string) => string),
) =>
  core("union-find", disjointSets(useRank, compress), growth, label, {
    id,
    name,
    time,
    space: "O(n)",
  });
const unionFind = defineFamily({
  id: "union-find",
  name: "Union-Find",
  category: "Data structures",
  sizeName: "Elements",
  size: { min: 10, max: 200_000 },
  quick: { from: 500, to: 5000 },
  distributions: data.UNION_DISTRIBUTIONS,
  metrics: ["links", "writes"],
  cores: [
    unionCore("uf-both", "Rank and compression", true, true, "O(n · α(n))", n, "n"),
    unionCore("uf-rank", "Union by rank only", true, false, "O(n log n)", nLogN, "n log n"),
    unionCore("uf-compress", "Path compression only", false, true, "O(n log n)", nLogN, "n log n"),
    unionCore("uf-none", "No optimization", false, false, "O(n²)", square, "n²"),
  ],
  generate: data.generateUnions,
  copy: (d) => d,
  dimensions: (d) => ({ n: d.n }),
  expect: (size) => ({ n: size }),
  digest: (output) => `${(output as { sets: number }).sets} sets`,
  preview: (d) =>
    `Unions ${Array.from({ length: Math.min(12, d.a.length) }, (_, k) => `(${d.a[k]}, ${d.b[k]})`).join(" ")}`,
  note: "One run builds the sets with n unions and then performs n finds. The times are for the whole run.",
});

const matching = defineFamily<strings.MatchData>({
  id: "string-matching",
  name: "String matching",
  category: "Strings",
  sizeName: "Length of the text",
  size: { min: 20, max: 200_000 },
  quick: { from: 1000, to: 10_000 },
  distributions: data.MATCH_DISTRIBUTIONS,
  metrics: ["comparisons", "memory"],
  cores: [
    core(
      "naive-string-matching",
      strings.naive,
      (d, x) => (x === "periodic" ? n(d) * (d.m ?? 1) : n(d)),
      (x) => (x === "periodic" ? "n · m" : "n"),
    ),
    core("knuth-morris-pratt", strings.kmp, (d) => n(d) + (d.m ?? 0), "n + m"),
    core("z-algorithm", strings.zMatch, (d) => n(d) + (d.m ?? 0), "n + m"),
  ],
  generate: data.generateMatch,
  copy: (d) => d,
  dimensions: (d) => ({ n: d.text.length, m: d.pattern.length }),
  expect: (size) => ({ n: size, m: data.patternLength(size) }),
  digest: (output, { text, pattern }) => {
    const found = output as readonly number[];
    return found.every((s) => text.startsWith(pattern, s))
      ? `${found.length} matches: ${found.slice(0, 20).join(", ")}`
      : "wrong position";
  },
  preview: (d) =>
    `Pattern ${d.pattern.slice(0, 24)}${d.pattern.length > 24 ? "…" : ""} in ${d.text.slice(0, 60)}${d.text.length > 60 ? "…" : ""}`,
  note: "The pattern has a tenth of the length of the text, but at most 200 characters.",
});

export const FAMILIES: readonly Family[] = [
  sorting,
  searching,
  traversal,
  paths,
  grid,
  trees,
  components,
  allPairs,
  fibonacci,
  lcs,
  knapsack,
  matching,
  unionFind,
];

export function getFamily(id: string): Family | undefined {
  return FAMILIES.find((f) => f.id === id);
}
