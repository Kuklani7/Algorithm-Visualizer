/**
 * Which algorithms can be compared, on what input, and what a difference between them means.
 * Every algorithm of a group accepts the same kind of input. To add one, add a lane.
 */
import type { AlgorithmId } from "@/algorithms/catalog";
import { getEntry } from "@/algorithms/catalog";
import { unionFind } from "@/algorithms/data-structures";
import * as dynamic from "@/algorithms/dynamic-programming";
import * as graph from "@/algorithms/graph";
import * as greedy from "@/algorithms/greedy";
import * as search from "@/algorithms/searching";
import * as sorting from "@/algorithms/sorting";
import * as strings from "@/algorithms/strings";
import { arrayField } from "@/algorithms/shared/array-trace";
import { graphField } from "@/algorithms/shared/graph-trace";
import { SHORTEST_PATH_EXAMPLE, ZERO_ONE_EXAMPLE } from "@/data/default-graph";
import * as strategies from "@/strategies";
import type { AlgorithmModule } from "@/types/algorithm";
import type { GraphInput, VertexId } from "@/types/graph";
import type { Fields, Operation, Row, Values } from "@/types/input";
import type { Metric } from "./metrics";

export interface Lane {
  readonly id: string;
  readonly name: string;
  readonly module: AlgorithmModule;
  /** Page of the algorithm. Strategies that can fail have none. */
  readonly entry?: AlgorithmId;
  /** Options that belong to this lane and not to the shared input. */
  readonly fixed?: Values;
  readonly time: string;
  readonly space: string;
  readonly isFlawed?: boolean;
  /** Replaces the usual warning of a flawed lane. */
  readonly warning?: string;
}

export const RELATIONS = {
  same: "Same problem, same answer",
  ties: "Same problem, several valid answers",
  different: "Different questions",
  flawed: "Correct algorithm against a strategy that can fail",
} as const;
export type RelationKind = keyof typeof RELATIONS;
export interface Relation {
  readonly kind: RelationKind;
  readonly text: string;
}

export interface ComparisonGroup {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly fields: Fields;
  readonly lanes: readonly Lane[];
  readonly metrics: readonly Metric[];
  readonly relate: (a: Lane, b: Lane, values: Values) => Relation;
  /** The answer as text. Equal text means that two lanes agree. */
  readonly answer: (output: unknown, values: Values, lane: Lane) => string;
}

const lane = (
  entry: AlgorithmId,
  module: AlgorithmModule,
  extra: Partial<Omit<Lane, "entry" | "module">> = {},
): Lane => {
  const { name, time, space } = getEntry(entry);
  return { id: entry, name, entry, module, time, space, ...extra };
};
const flawed = (id: string, name: string, module: AlgorithmModule, time: string, space: string) =>
  ({ id, name, module, time, space, isFlawed: true }) satisfies Lane;

const COMPARISONS: Metric = { id: "comparisons", label: "Comparisons", counter: "comparisons" };
const DISCOVERED: Metric = {
  id: "discovered",
  label: "Vertices discovered after the start",
  counter: "vertices discovered",
  ops: ["Discover", "Recurse"],
};
const same = (text: string) => (): Relation => ({ kind: "same", text });
const has = (a: Lane, b: Lane, ...ids: string[]) => ids.includes(a.id) || ids.includes(b.id);
const both = (a: Lane, b: Lane, ...ids: string[]) => ids.includes(a.id) && ids.includes(b.id);

/** Runs every operation of a log, not just the last, as one execution. */
export function replayAll(module: AlgorithmModule): AlgorithmModule {
  return {
    ...module,
    run(values, recorder) {
      const log = values.log as readonly Operation[];
      let output: unknown = null;
      log.forEach((_, i) => {
        output = module.run(
          { ...values, log: log.slice(0, i + 1) },
          i === log.length - 1
            ? recorder
            : {
                step: (build) => recorder.step(() => ({ ...build(), result: undefined })),
              },
        );
      });
      return output;
    },
  };
}

const replayedUnionFind = replayAll(unionFind);
const unionLane = (id: string, name: string, strategy: string, compress: boolean, time: string) =>
  ({
    id,
    name,
    module: replayedUnionFind,
    fixed: { strategy, compress },
    time,
    space: "O(n)",
  }) satisfies Lane;

const quick = (pivot: string, name: string): Lane =>
  lane("quick-sort", sorting.quickSort, {
    id: `quick-${pivot}`,
    name: `Quick Sort, ${name}`,
    fixed: { pivot },
  });

const knapsackTotal = (output: unknown) => `Total value ${(output as { total: number }).total}`;
const weightOf = (values: Values, chosen: readonly number[]) =>
  chosen.reduce((sum, i) => sum + ((values.intervals as readonly Row[])[i]?.weight ?? 0), 0);

const isUnit = ({ graph: g }: GraphInput) => g.edges.every((e) => e.weight === 1);

export const GROUPS: readonly ComparisonGroup[] = [
  {
    id: "traversal",
    name: "Graph traversal",
    category: "Graph algorithms",
    fields: graph.bfs.fields,
    lanes: [lane("bfs", graph.bfs), lane("dfs", graph.dfs)],
    metrics: [
      DISCOVERED,
      { id: "edges", label: "Edge examinations", ops: ["Examine edge"] },
      { id: "peak", label: "Largest queue or call stack", peak: ["Queue", "Call stack"] },
    ],
    relate: () => ({
      kind: "different",
      text: "Both visit every reachable vertex, but in a different order by design. Only BFS finds paths with the fewest edges, so neither order is a mistake.",
    }),
    answer: (output) => `Order ${(output as { order: VertexId[] }).order.join(" ")}`,
  },
  {
    id: "shortest-paths",
    name: "Shortest paths",
    category: "Graph algorithms",
    fields: {
      graph: graphField(SHORTEST_PATH_EXAMPLE, {
        weighted: true,
        needsSource: true,
        needsTarget: true,
      }),
    },
    lanes: [
      lane("dijkstra", graph.dijkstra),
      lane("bellman-ford", graph.bellmanFord),
      lane("zero-one-bfs", graph.zeroOneBfs),
      lane("bfs", graph.bfs),
      lane("bidirectional-bfs", graph.bidirectionalBfs),
    ],
    metrics: [
      {
        id: "relaxations",
        label: "Edge examinations",
        counter: "relaxations",
        ops: ["Examine edge", "Push back", "Push front", "No improvement"],
      },
      {
        id: "updates",
        label: "Successful relaxations",
        counter: "updates",
        ops: ["Push back", "Push front"],
      },
      {
        id: "extractions",
        label: "Queue extractions",
        ops: ["Extract minimum", "Skip stale entry", "Dequeue", "Pop front"],
      },
      {
        id: "peak",
        label: "Largest queue",
        peak: ["Priority queue", "Queue", "Deque"],
      },
    ],
    relate: (a, b, values) => {
      if (!has(a, b, "bfs", "bidirectional-bfs"))
        return {
          kind: "ties",
          text: "Both minimize the total weight, so the cost must match. If several paths share that cost, they may report different ones.",
        };
      if (both(a, b, "bfs", "bidirectional-bfs"))
        return {
          kind: "ties",
          text: "Both minimize the number of edges, so the distance must match. The bidirectional search usually discovers fewer vertices.",
        };
      return isUnit(values.graph as GraphInput)
        ? {
            kind: "ties",
            text: "Every weight is 1, so the fewest edges and the smallest weight are the same thing. BFS gets there without a priority queue.",
          }
        : {
            kind: "different",
            text: "On this graph, weights differ. BFS counts edges and the other algorithm adds weights, so different answers are expected.",
          };
    },
    answer: (output, values, { id }) => {
      const target = (values.graph as GraphInput).target;
      const { dist, distance } = output as {
        dist?: Map<VertexId, number>;
        distance?: number | null;
      };
      const value = dist ? (target ? dist.get(target) : undefined) : (distance ?? undefined);
      const unit = id === "bfs" || id === "bidirectional-bfs" ? "edges" : "cost";
      return value === undefined || !Number.isFinite(value)
        ? `No path to ${target ?? "the target"}`
        : unit === "edges" && !isUnit(values.graph as GraphInput)
          ? `${value} edges`
          : `Distance ${value}`;
    },
  },
  {
    id: "grid-paths",
    name: "Pathfinding on a grid",
    category: "Graph algorithms",
    fields: { grid: graph.aStar.fields.grid },
    lanes: [
      lane("dijkstra", graph.aStar, {
        id: "zero",
        name: "Dijkstra's Algorithm",
        fixed: { heuristic: "zero" },
      }),
      lane("a-star", graph.aStar, {
        id: "manhattan",
        name: "A*, Manhattan distance",
        fixed: { heuristic: "manhattan" },
      }),
      lane("a-star", graph.aStar, {
        id: "euclidean",
        name: "A*, Euclidean distance",
        fixed: { heuristic: "euclidean" },
      }),
    ],
    metrics: [
      { id: "closed", label: "Cells processed", counter: "closed cells" },
      { id: "peak", label: "Largest open set", counter: "open cells" },
    ],
    relate: same(
      "With an estimate of 0, A* is Dijkstra's algorithm. All three estimates never exceed the true distance, so the path length must match. Only the number of cells differs.",
    ),
    answer: (output) => {
      const { cost } = output as { cost: number | null };
      return cost === null || !Number.isFinite(cost) ? "No path" : `Path of ${cost} moves`;
    },
  },
  {
    id: "spanning-trees",
    name: "Minimum spanning trees",
    category: "Graph algorithms",
    fields: graph.prim.fields,
    lanes: [
      lane("prim", graph.prim),
      lane("kruskal", graph.kruskal),
      lane("boruvka", graph.boruvka),
    ],
    metrics: [
      { id: "chosen", label: "Edges chosen", counter: "edges chosen" },
      { id: "rejected", label: "Edges rejected", ops: ["Reject edge", "Reject"] },
      { id: "total", label: "Total weight", counter: "total weight" },
      { id: "peak", label: "Largest priority queue", peak: ["Priority queue"] },
    ],
    relate: () => ({
      kind: "ties",
      text: "The total weight must match. When weights repeat, the chosen edges can differ and both trees are still minimal.",
    }),
    answer: (output) => `Total weight ${(output as { total: number }).total}`,
  },
  {
    id: "strong-components",
    name: "Strongly connected components",
    category: "Graph algorithms",
    fields: graph.kosaraju.fields,
    lanes: [lane("kosaraju", graph.kosaraju), lane("tarjan", graph.tarjan)],
    metrics: [
      { id: "visits", label: "Vertex visits", ops: ["Visit", "Collect"] },
      { id: "peak", label: "Largest stack", peak: ["Stack", "Call stack"] },
    ],
    relate: same(
      "The components must match. Kosaraju's algorithm visits every vertex twice, Tarjan's once. They may list the components in a different order.",
    ),
    answer: (output) =>
      (output as { components: VertexId[][] }).components
        .map((c) => `{${[...c].sort().join(", ")}}`)
        .sort()
        .join(" "),
  },
  {
    id: "sorting",
    name: "Sorting",
    category: "Sorting",
    fields: { values: arrayField([38, 27, 43, 3, 9, 82, 10, 27]) },
    lanes: [
      lane("bubble-sort", sorting.bubbleSort),
      lane("selection-sort", sorting.selectionSort),
      lane("insertion-sort", sorting.insertionSort),
      lane("merge-sort", sorting.mergeSort),
      quick("last", "last pivot"),
      quick("first", "first pivot"),
      quick("median", "median of three"),
      quick("random", "random pivot"),
      lane("heap-sort", sorting.heapSort),
      lane("counting-sort", sorting.countingSort),
      lane("radix-sort", sorting.radixSort),
    ],
    metrics: [
      COMPARISONS,
      { id: "swaps", label: "Swaps", counter: "swaps" },
      { id: "writes", label: "Writes", counter: "writes" },
      { id: "depth", label: "Recursion depth", depth: "Recursion tree" },
    ],
    relate: (a, b) => ({
      kind: "same",
      text: has(a, b, "counting-sort", "radix-sort")
        ? "The sorted array must match. Counting and radix sort never compare two values, so their work shows up as writes instead of comparisons."
        : "The sorted array must match. What differs is how many comparisons, swaps and writes it takes.",
    }),
    answer: (output) => `Sorted: ${(output as { values: number[] }).values.join(", ")}`,
  },
  {
    id: "searching",
    name: "Searching a sorted array",
    category: "Searching",
    fields: search.binarySearch.fields,
    lanes: [
      lane("linear-search", search.linearSearch),
      lane("binary-search", search.binarySearch),
      lane("jump-search", search.jumpSearch),
      lane("lower-bound", search.lowerBound),
      lane("upper-bound", search.upperBound),
    ],
    metrics: [COMPARISONS],
    relate: (a, b) =>
      has(a, b, "lower-bound", "upper-bound")
        ? {
            kind: "different",
            text: "These answer different questions. The lower bound is the first position with a value of at least the target, the upper bound the first with a larger value. A search returns a position that holds the target.",
          }
        : {
            kind: "ties",
            text: "All of them find the target if it is there. If it occurs several times, they may return different positions, and each is correct.",
          },
    answer: (output, _, { id }) =>
      id.endsWith("bound")
        ? `Position ${String(output)}`
        : output === -1
          ? "Not found"
          : `Found at index ${String(output)}`,
  },
  {
    id: "string-matching",
    name: "String matching",
    category: "Strings",
    fields: strings.naiveStringMatching.fields,
    lanes: [
      lane("naive-string-matching", strings.naiveStringMatching),
      lane("knuth-morris-pratt", strings.knuthMorrisPratt),
      lane("z-algorithm", strings.zAlgorithm),
    ],
    metrics: [
      { id: "comparisons", label: "Character comparisons", counter: "comparisons" },
      { id: "shifts", label: "Pattern placements", ops: ["Align", "Shift pattern"] },
    ],
    relate: same(
      "All of them report every position of the pattern, so the answers must match. They differ in how often they compare a character that was already read.",
    ),
    answer: (output) => {
      const found = output as readonly number[];
      return found.length === 0 ? "No match" : `Matches at ${found.join(", ")}`;
    },
  },
  {
    id: "fibonacci",
    name: "Ways to run a recurrence",
    category: "Dynamic programming",
    fields: { n: { ...dynamic.fibonacci.fields.n, max: 20 } },
    lanes: (
      [
        ["naive", "Naive recursion", "O(2ⁿ)", "O(n)"],
        ["memo", "Memoization", "O(n)", "O(n)"],
        ["table", "Tabulation", "O(n)", "O(n)"],
        ["rolling", "Space-optimized", "O(n)", "O(1)"],
      ] as const
    ).map(([method, name, time, space]) =>
      lane("fibonacci", dynamic.fibonacci, { id: method, name, fixed: { method }, time, space }),
    ),
    metrics: [
      { id: "calls", label: "Function calls", counter: "calls" },
      { id: "hits", label: "Cache hits", counter: "cache hits" },
      { id: "repeated", label: "Repeated calls", counter: "repeated calls" },
      { id: "states", label: "Table updates", ops: ["Compute", "Shift", "Advance"] },
    ],
    relate: same(
      "All four compute the same number. They differ in how often they solve the same subproblem and in how much they remember.",
    ),
    answer: (output) => `F(n) = ${(output as { value: number }).value}`,
  },
  {
    id: "coin-change",
    name: "Coin change",
    category: "Greedy and optimization",
    fields: {
      ...dynamic.coinChange.fields,
      amount: { ...dynamic.coinChange.fields.amount, default: 6 },
    },
    lanes: [
      flawed(
        "greedy-coins",
        "Greedy: largest coin first",
        strategies.greedyCoins,
        "O(A + c log c)",
        "O(1)",
      ),
      lane("coin-change", dynamic.coinChange),
    ],
    metrics: [
      { id: "decisions", label: "Coins tried in order", ops: ["Take coin", "Next coin"] },
      { id: "states", label: "Table cells computed", ops: ["Compute"] },
    ],
    relate: () => ({
      kind: "flawed",
      text: "Always paying the largest coin is optimal for some coin systems and wrong for others. Dynamic programming is always optimal.",
    }),
    answer: (output) => {
      const coins = Array.isArray(output)
        ? (output as number[])
        : ((output as { coins: number[] | null } | null)?.coins ?? null);
      return coins === null
        ? "No way to pay found"
        : `${coins.length} ${coins.length === 1 ? "coin" : "coins"}`;
    },
  },
  {
    id: "knapsack",
    name: "0/1 knapsack",
    category: "Greedy and optimization",
    fields: dynamic.knapsack.fields,
    lanes: [
      ...(["value", "weight", "ratio"] as const).map((rule) =>
        flawed(
          `knapsack-${rule}`,
          `Greedy: ${strategies.KNAPSACK_RULES[rule].name.toLowerCase()}`,
          strategies.greedyKnapsack(rule),
          "O(n log n)",
          "O(n)",
        ),
      ),
      lane("knapsack", dynamic.knapsack),
    ],
    metrics: [
      { id: "decisions", label: "Items considered", ops: ["Take item", "Skip item"] },
      {
        id: "states",
        label: "Table cells computed",
        ops: ["Include", "Exclude", "Does not fit"],
      },
    ],
    relate: (a, b) =>
      a.isFlawed && b.isFlawed
        ? {
            kind: "flawed",
            text: "Neither rule guarantees the largest value. Which one does better depends on the items.",
          }
        : {
            kind: "flawed",
            text: "The greedy rule may end below the largest value. Dynamic programming considers every useful combination.",
          },
    answer: knapsackTotal,
  },
  {
    id: "interval-scheduling",
    name: "Interval scheduling",
    category: "Greedy and optimization",
    fields: greedy.intervalScheduling.fields,
    lanes: [
      lane("interval-scheduling", greedy.intervalScheduling, {
        name: "Earliest finish first",
      }),
      ...(["start", "duration", "conflicts"] as const).map((rule) =>
        flawed(
          `interval-${rule}`,
          strategies.INTERVAL_RULES[rule].name,
          strategies.greedyIntervals(rule),
          "O(n²)",
          "O(n)",
        ),
      ),
    ],
    metrics: [{ id: "selected", label: "Intervals selected", counter: "selected" }],
    relate: (a, b) =>
      has(a, b, "interval-scheduling")
        ? {
            kind: "flawed",
            text: "Taking the earliest finish is always optimal. The other rules sound reasonable, and each fails on some inputs.",
          }
        : { kind: "flawed", text: "Neither rule guarantees the largest number of intervals." },
    answer: (output) => {
      const chosen = Array.isArray(output) ? output : (output as { chosen: number[] }).chosen;
      return `${chosen.length} ${chosen.length === 1 ? "interval" : "intervals"}`;
    },
  },
  {
    id: "weighted-intervals",
    name: "Weighted interval scheduling",
    category: "Greedy and optimization",
    fields: dynamic.weightedIntervalScheduling.fields,
    lanes: [
      flawed(
        "interval-end-weighted",
        "Greedy: earliest finish, weights ignored",
        strategies.greedyIntervals("end", true),
        "O(n²)",
        "O(n)",
      ),
      lane("weighted-interval-scheduling", dynamic.weightedIntervalScheduling),
    ],
    metrics: [
      { id: "selected", label: "Intervals selected", counter: "selected" },
      { id: "states", label: "Table cells computed", ops: ["Take", "Skip"] },
    ],
    relate: () => ({
      kind: "flawed",
      text: "The greedy rule maximizes the number of intervals. Here the total weight counts, which is a different goal.",
    }),
    answer: (output, values) =>
      `Total weight ${weightOf(values, (output as { chosen: number[] }).chosen)}`,
  },
  {
    id: "caching",
    name: "Cache replacement",
    category: "Greedy and optimization",
    fields: greedy.offlineCaching.fields,
    lanes: [
      flawed("fifo", "First in, first out", strategies.fifoCaching, "O(n · k)", "O(k)"),
      flawed("lru", "Least recently used", strategies.lruCaching, "O(n · k)", "O(k)"),
      lane("offline-caching", greedy.offlineCaching, { name: "Farthest in future" }),
    ],
    metrics: [
      { id: "hits", label: "Cache hits", counter: "hits" },
      { id: "misses", label: "Cache misses", counter: "misses" },
      { id: "evictions", label: "Evictions", counter: "evictions" },
    ],
    relate: (a, b) =>
      has(a, b, "offline-caching")
        ? {
            kind: "flawed",
            text: "Farthest in future knows all requests in advance, which a real cache does not. It is the best possible result, not a fair competitor.",
          }
        : {
            kind: "different",
            text: "Both decide from the past only. Neither is better on every sequence.",
          },
    answer: (output) => `${(output as { misses: number }).misses} misses`,
  },
  {
    id: "union-find",
    name: "Union-Find optimizations",
    category: "Data structures",
    fields: { log: unionFind.fields.log },
    lanes: [
      unionLane("uf-none", "No optimization", "none", false, "O(n)"),
      unionLane("uf-compress", "Path compression only", "none", true, "O(log n) amortized"),
      unionLane("uf-rank", "Union by rank only", "rank", false, "O(log n)"),
      unionLane("uf-both", "Rank and compression", "rank", true, "O(α(n)) amortized"),
      unionLane("uf-size", "Size and compression", "size", true, "O(α(n)) amortized"),
    ],
    metrics: [
      { id: "follow", label: "Parent links followed", ops: ["Follow parent"] },
      { id: "compress", label: "Links changed by compression", ops: ["Compress path"] },
      { id: "sets", label: "Sets", counter: "components" },
    ],
    relate: same(
      "The sets must match. The trees look different, and so does the number of links a Find has to follow.",
    ),
    answer: (output) => {
      const { parent } = output as { parent: Map<number, number> };
      const root = (x: number): number => {
        const up = parent.get(x);
        return up === undefined || up === x ? x : root(up);
      };
      const sets = new Map<number, number[]>();
      for (const x of [...parent.keys()].sort((a, b) => a - b))
        sets.set(root(x), [...(sets.get(root(x)) ?? []), x]);
      return [...sets.values()].map((s) => `{${s.join(", ")}}`).join(" ");
    },
  },
];

export function getGroup(id: string): ComparisonGroup | undefined {
  return GROUPS.find((g) => g.id === id);
}

const unitExample: GraphInput = {
  ...ZERO_ONE_EXAMPLE,
  graph: {
    ...ZERO_ONE_EXAMPLE.graph,
    edges: ZERO_ONE_EXAMPLE.graph.edges.map((e) => ({ ...e, weight: 1 })),
  },
};

export interface ComparisonPreset {
  readonly id: string;
  readonly name: string;
  readonly group: string;
  readonly lanes: readonly string[];
  readonly values?: Values;
}

export const PRESETS: readonly ComparisonPreset[] = [
  { id: "bfs-dfs", name: "BFS and DFS", group: "traversal", lanes: ["bfs", "dfs"] },
  {
    id: "dijkstra-bellman-ford",
    name: "Dijkstra and Bellman-Ford",
    group: "shortest-paths",
    lanes: ["dijkstra", "bellman-ford"],
  },
  {
    id: "dijkstra-a-star",
    name: "Dijkstra and A* on a grid",
    group: "grid-paths",
    lanes: ["zero", "manhattan"],
  },
  {
    id: "bfs-bidirectional",
    name: "BFS and bidirectional BFS",
    group: "shortest-paths",
    lanes: ["bfs", "bidirectional-bfs"],
    values: { graph: unitExample },
  },
  {
    id: "bfs-dijkstra",
    name: "BFS and Dijkstra with equal weights",
    group: "shortest-paths",
    lanes: ["bfs", "dijkstra"],
    values: { graph: unitExample },
  },
  {
    id: "zero-one-dijkstra",
    name: "0-1 BFS and Dijkstra",
    group: "shortest-paths",
    lanes: ["zero-one-bfs", "dijkstra"],
    values: { graph: ZERO_ONE_EXAMPLE },
  },
  {
    id: "prim-kruskal",
    name: "Prim and Kruskal",
    group: "spanning-trees",
    lanes: ["prim", "kruskal"],
  },
  {
    id: "kosaraju-tarjan",
    name: "Kosaraju and Tarjan",
    group: "strong-components",
    lanes: ["kosaraju", "tarjan"],
  },
  {
    id: "merge-quick",
    name: "Merge sort and quick sort",
    group: "sorting",
    lanes: ["merge-sort", "quick-last"],
  },
  {
    id: "merge-heap",
    name: "Merge sort and heap sort",
    group: "sorting",
    lanes: ["merge-sort", "heap-sort"],
  },
  {
    id: "bubble-selection",
    name: "Bubble sort and selection sort",
    group: "sorting",
    lanes: ["bubble-sort", "selection-sort"],
  },
  {
    id: "insertion-bubble",
    name: "Insertion sort and bubble sort",
    group: "sorting",
    lanes: ["insertion-sort", "bubble-sort"],
  },
  {
    id: "pivots",
    name: "Quick sort pivots",
    group: "sorting",
    lanes: ["quick-first", "quick-last", "quick-median", "quick-random"],
    values: { values: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  },
  {
    id: "counting-merge",
    name: "Counting sort and merge sort",
    group: "sorting",
    lanes: ["counting-sort", "merge-sort"],
    values: { values: [4, 2, 2, 8, 3, 3, 1, 7] },
  },
  {
    id: "radix-quick",
    name: "Radix sort and quick sort",
    group: "sorting",
    lanes: ["radix-sort", "quick-last"],
  },
  {
    id: "linear-binary",
    name: "Linear search and binary search",
    group: "searching",
    lanes: ["linear-search", "binary-search"],
  },
  {
    id: "binary-jump",
    name: "Binary search and jump search",
    group: "searching",
    lanes: ["binary-search", "jump-search"],
  },
  {
    id: "bounds",
    name: "Lower bound and upper bound",
    group: "searching",
    lanes: ["lower-bound", "upper-bound"],
    values: { target: 16 },
  },
  {
    id: "prim-kruskal-boruvka",
    name: "Three ways to a spanning tree",
    group: "spanning-trees",
    lanes: ["prim", "kruskal", "boruvka"],
  },
  {
    id: "naive-kmp",
    name: "Naive matching and Knuth-Morris-Pratt",
    group: "string-matching",
    lanes: ["naive-string-matching", "knuth-morris-pratt"],
    values: { text: "AAAAAAAAAAAAAAAB", pattern: "AAAAAB" },
  },
  {
    id: "kmp-z",
    name: "Knuth-Morris-Pratt and the Z algorithm",
    group: "string-matching",
    lanes: ["knuth-morris-pratt", "z-algorithm"],
  },
  {
    id: "naive-memo",
    name: "Naive recursion and memoization",
    group: "fibonacci",
    lanes: ["naive", "memo"],
  },
  {
    id: "memo-table",
    name: "Memoization and tabulation",
    group: "fibonacci",
    lanes: ["memo", "table"],
  },
  {
    id: "table-rolling",
    name: "Tabulation and space optimization",
    group: "fibonacci",
    lanes: ["table", "rolling"],
  },
  {
    id: "greedy-coins",
    name: "Greedy and optimal coin change",
    group: "coin-change",
    lanes: ["greedy-coins", "coin-change"],
  },
  {
    id: "greedy-knapsack",
    name: "Greedy rules and optimal knapsack",
    group: "knapsack",
    lanes: ["knapsack-value", "knapsack-weight", "knapsack-ratio", "knapsack"],
  },
  {
    id: "interval-rules",
    name: "Interval scheduling rules",
    group: "interval-scheduling",
    lanes: ["interval-scheduling", "interval-start", "interval-duration", "interval-conflicts"],
  },
  {
    id: "weighted-intervals",
    name: "Greedy and optimal weighted intervals",
    group: "weighted-intervals",
    lanes: ["interval-end-weighted", "weighted-interval-scheduling"],
  },
  {
    id: "caching",
    name: "FIFO, LRU and farthest in future",
    group: "caching",
    lanes: ["fifo", "lru", "offline-caching"],
  },
  {
    id: "union-find",
    name: "Union-Find optimizations",
    group: "union-find",
    lanes: ["uf-none", "uf-compress", "uf-rank", "uf-both"],
  },
];
