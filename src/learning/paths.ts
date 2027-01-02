/** Learning paths. Completion is derived from what someone has really done, never ticked off. */
import type { AlgorithmId } from "@/algorithms/catalog";
import type { Overview } from "./progress";

export type Task =
  /** Watch an execution to its last step. */
  | { readonly kind: "watch"; readonly algorithm: AlgorithmId }
  | { readonly kind: "challenge"; readonly id: string }
  | { readonly kind: "predict" | "manual"; readonly algorithm: AlgorithmId }
  | { readonly kind: "counterexample"; readonly problem: string }
  | { readonly kind: "benchmark" };

export interface PathModule {
  readonly title: string;
  readonly text: string;
  readonly tasks: readonly Task[];
}
export interface LearningPath {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly objectives: readonly string[];
  /** Ids of other paths. */
  readonly prerequisites: readonly string[];
  readonly modules: readonly PathModule[];
}

const watch = (...ids: AlgorithmId[]): Task[] =>
  ids.map((algorithm) => ({ kind: "watch", algorithm }));
const solve = (...ids: string[]): Task[] => ids.map((id) => ({ kind: "challenge", id }));
const predict = (algorithm: AlgorithmId): Task => ({ kind: "predict", algorithm });
const manual = (algorithm: AlgorithmId): Task => ({ kind: "manual", algorithm });
const refute = (problem: string): Task => ({ kind: "counterexample", problem });
const benchmark: Task = { kind: "benchmark" };

export const PATHS: readonly LearningPath[] = [
  {
    id: "fundamentals",
    title: "Algorithm fundamentals",
    description: "Read pseudocode, count operations and describe how a running time grows.",
    objectives: [
      "Follow an algorithm step by step and name its state",
      "Count the operations of loops and recursions",
      "Tell a worst case from an average case",
    ],
    prerequisites: [],
    modules: [
      {
        title: "Stepping through an algorithm",
        text: "Linear search is the smallest useful example. Watch which line of the pseudocode runs, which variable changes, and when the algorithm can stop.",
        tasks: watch("linear-search"),
      },
      {
        title: "Counting work",
        text: "The running time counts basic operations as a function of the input size. Nested loops multiply, and constant factors do not change the order of growth.",
        tasks: [...watch("bubble-sort"), ...solve("count-loops", "doubling")],
      },
      {
        title: "Halving the problem",
        text: "When every step removes half of what is left, about log₂ n steps are enough. Binary search is the standard example, and it needs sorted data.",
        tasks: [...watch("binary-search"), ...solve("binary-probes")],
      },
      {
        title: "Recursion and recurrences",
        text: "A recursive algorithm solves smaller copies of its problem. Its running time follows from how many copies there are, how small they are, and the work between the calls.",
        tasks: [...watch("fibonacci", "merge-sort"), ...solve("recurrences")],
      },
      {
        title: "Theory and measurement",
        text: "Orders of growth describe large inputs. Measure two algorithms in your browser and see where the theory becomes visible, and what it leaves out.",
        tasks: [benchmark],
      },
    ],
  },
  {
    id: "sorting-and-searching",
    title: "Sorting and searching",
    description: "From simple quadratic sorts to divide and conquer, and searching in sorted data.",
    objectives: [
      "Explain the invariant of each simple sort",
      "Choose a sort for given data and say why",
      "Use binary search for values and for bounds",
    ],
    prerequisites: ["fundamentals"],
    modules: [
      {
        title: "Quadratic sorts",
        text: "Insertion sort keeps a sorted prefix, selection sort fixes one final position per pass. Both are quadratic in general, but insertion sort is fast on data that is almost sorted.",
        tasks: [
          ...watch("insertion-sort", "selection-sort"),
          ...solve("insertion-shifts", "selection-passes"),
          manual("insertion-sort"),
        ],
      },
      {
        title: "Divide and conquer",
        text: "Merge sort splits blindly and works while merging. Quick sort works while splitting and needs a good pivot. That difference decides their worst cases.",
        tasks: [
          ...watch("merge-sort", "quick-sort"),
          ...solve("partition"),
          predict("quick-sort"),
          refute("pivots"),
        ],
      },
      {
        title: "Heaps and keys",
        text: "Heap sort selects maxima with a heap inside the array. Counting and radix sort never compare two elements, which is why the comparison bound does not apply to them.",
        tasks: [
          ...watch("heap-sort", "counting-sort", "radix-sort"),
          ...solve("build-heap", "stability"),
        ],
      },
      {
        title: "Searching sorted data",
        text: "A search for a bound asks for the first position where a condition becomes true. This form of binary search solves far more problems than finding one value.",
        tasks: [
          ...watch("lower-bound", "upper-bound"),
          ...solve("lower-bound", "search-worst-case"),
          manual("binary-search"),
        ],
      },
      {
        title: "Selection",
        text: "The k-th smallest element can be found without sorting everything, because only one side of a partition matters.",
        tasks: watch("quick-select"),
      },
    ],
  },
  {
    id: "graph-traversal",
    title: "Graph traversal",
    description: "Breadth-first and depth-first search, and the problems they solve directly.",
    objectives: [
      "Simulate both traversals by hand",
      "Recognize components, cycles and bipartite graphs",
      "Order tasks with dependencies",
    ],
    prerequisites: ["fundamentals"],
    modules: [
      {
        title: "Breadth-first search",
        text: "A queue makes vertices come out in the order of their distance from the start. That gives paths with the fewest edges.",
        tasks: [...watch("bfs"), ...solve("bfs-order", "bfs-distance"), manual("bfs")],
      },
      {
        title: "Depth-first search",
        text: "The call stack remembers the way back. Discovery and finishing times reveal the structure of the graph.",
        tasks: [...watch("dfs"), ...solve("dfs-order", "stack-or-queue"), predict("dfs")],
      },
      {
        title: "Components, colors and cycles",
        text: "Each of these questions is one traversal with a little extra bookkeeping.",
        tasks: [
          ...watch("connected-components", "bipartite-check", "cycle-detection"),
          ...solve("count-components"),
        ],
      },
      {
        title: "Topological order",
        text: "In a directed graph without cycles, the vertices can be ordered so that every edge points forward.",
        tasks: [
          ...watch("topological-sort"),
          ...solve("topological-order"),
          manual("topological-sort"),
        ],
      },
      {
        title: "Strongly connected components",
        text: "Two different ways to find the groups of vertices that can all reach each other, both in linear time.",
        tasks: watch("kosaraju", "tarjan"),
      },
    ],
  },
  {
    id: "shortest-paths",
    title: "Shortest paths",
    description: "Choose the right algorithm for unweighted, weighted and negative edges.",
    objectives: [
      "Explain relaxation and when a distance is final",
      "Say why negative edges break Dijkstra's algorithm",
      "Pick an algorithm from the properties of a graph",
    ],
    prerequisites: ["graph-traversal"],
    modules: [
      {
        title: "Dijkstra's algorithm",
        text: "With weights that are never negative, the closest open vertex cannot be reached more cheaply later. Its distance is final.",
        tasks: [
          ...watch("dijkstra"),
          ...solve("dijkstra-distance", "shortest-path", "dijkstra-order"),
          manual("dijkstra"),
        ],
      },
      {
        title: "Negative edges",
        text: "Bellman-Ford relaxes all edges again and again. It is slower, accepts negative weights, and reports negative cycles.",
        tasks: [...watch("bellman-ford"), ...solve("negative-edge"), refute("negative-edges")],
      },
      {
        title: "Using the structure",
        text: "Weights of 0 and 1, graphs without cycles and grids with an estimate of the remaining distance all allow something faster.",
        tasks: watch("zero-one-bfs", "dag-shortest-path", "a-star"),
      },
      {
        title: "All pairs",
        text: "Floyd-Warshall is dynamic programming over the set of allowed intermediate vertices.",
        tasks: watch("floyd-warshall"),
      },
    ],
  },
  {
    id: "spanning-trees",
    title: "Minimum spanning trees",
    description: "Connect everything as cheaply as possible, and see why greedy choices are safe.",
    objectives: [
      "Use the cut property to justify an edge",
      "Simulate Prim's and Kruskal's algorithms",
      "Explain the role of union-find",
    ],
    prerequisites: ["graph-traversal"],
    modules: [
      {
        title: "Growing one tree",
        text: "Prim's algorithm always adds the cheapest edge that leaves the tree built so far.",
        tasks: [...watch("prim"), ...solve("mst-weight"), manual("prim")],
      },
      {
        title: "Joining many trees",
        text: "Kruskal's algorithm takes edges from cheapest to most expensive and skips those that close a cycle.",
        tasks: [...watch("kruskal"), ...solve("mst-edges", "first-rejected"), manual("kruskal")],
      },
      {
        title: "Union-find",
        text: "Union by rank and path compression make the test whether two vertices are connected almost free.",
        tasks: [...watch("union-find"), ...solve("count-sets")],
      },
      {
        title: "In rounds",
        text: "Borůvka's algorithm lets every component choose its cheapest edge at the same time. Each round at least halves the number of components.",
        tasks: watch("boruvka"),
      },
    ],
  },
  {
    id: "greedy",
    title: "Greedy algorithms",
    description: "When local choices lead to an optimum, how to prove it, and how they fail.",
    objectives: [
      "State an exchange argument",
      "Find a counterexample to a greedy rule that fails",
      "Separate problems that allow greedy from those that do not",
    ],
    prerequisites: ["fundamentals"],
    modules: [
      {
        title: "Intervals",
        text: "Taking the interval that ends first leaves the most room. An exchange argument shows that this never costs anything.",
        tasks: [
          ...watch("interval-scheduling", "interval-partitioning"),
          ...solve("most-activities", "break-earliest-start"),
        ],
      },
      {
        title: "Codes and deadlines",
        text: "Huffman coding joins the two rarest symbols, and minimizing lateness orders jobs by deadline. Both proofs exchange neighbors.",
        tasks: [...watch("huffman-coding", "minimize-lateness"), ...solve("huffman-bits")],
      },
      {
        title: "Where greedy fails",
        text: "A rule that sounds right can still be wrong. Search for an input on which it fails.",
        tasks: [
          refute("coins"),
          refute("knapsack"),
          ...solve("break-greedy-coins", "break-ratio-knapsack"),
        ],
      },
      {
        title: "Caching",
        text: "Evicting the page that is needed farthest in the future is optimal, but it needs to know the future.",
        tasks: [...watch("offline-caching"), ...solve("cache-misses"), refute("caching")],
      },
    ],
  },
  {
    id: "dynamic-programming",
    title: "Dynamic programming",
    description: "Define a state, find the recurrence, and fill a table in the right order.",
    objectives: [
      "Recognize overlapping subproblems",
      "Write a recurrence with its base cases",
      "Recover the solution itself from a table",
    ],
    prerequisites: ["fundamentals"],
    modules: [
      {
        title: "From recursion to a table",
        text: "The naive recursion solves the same subproblems over and over. Storing each answer once changes exponential time into linear time.",
        tasks: watch("fibonacci", "climbing-stairs", "house-robber"),
      },
      {
        title: "Choices with a capacity",
        text: "For every item there are two options. The table compares them for every capacity.",
        tasks: [
          ...watch("knapsack", "unbounded-knapsack", "coin-change", "subset-sum"),
          ...solve("fewest-coins", "pack-the-bag"),
          manual("knapsack"),
        ],
      },
      {
        title: "Two sequences",
        text: "A cell describes the best answer for two prefixes. It depends on the cells above, to the left and diagonal.",
        tasks: [
          ...watch("longest-common-subsequence", "edit-distance"),
          ...solve("common-letters", "typing-errors"),
          predict("longest-common-subsequence"),
        ],
      },
      {
        title: "Subsequences and intervals",
        text: "Sometimes the state is the last element used, and sometimes a whole interval. Intervals are filled from short to long.",
        tasks: [
          ...watch(
            "longest-increasing-subsequence",
            "weighted-interval-scheduling",
            "longest-palindromic-subsequence",
            "matrix-chain-multiplication",
          ),
          ...solve("rising-numbers"),
        ],
      },
      {
        title: "Paths in a grid",
        text: "Counting paths and finding the cheapest one use the same table and a different way to combine two neighbors.",
        tasks: watch("unique-paths", "minimum-path-sum"),
      },
    ],
  },
  {
    id: "data-structures",
    title: "Trees and data structures",
    description: "Keep data in a shape that makes the next operation cheap.",
    objectives: [
      "Choose a structure from the operations that are needed",
      "Maintain the invariants of search trees and heaps",
      "Answer range queries in logarithmic time",
    ],
    prerequisites: ["fundamentals"],
    modules: [
      {
        title: "Linear structures",
        text: "Stacks, queues and linked lists differ in which end is cheap. That is all there is to them, and it decides what they are good for.",
        tasks: watch("stack", "queue", "linked-list", "doubly-linked-list", "deque"),
      },
      {
        title: "Search trees",
        text: "A search tree is as fast as it is flat. AVL and red-black trees use rotations to stay flat.",
        tasks: [
          ...watch("binary-search-tree", "avl-tree", "red-black-tree"),
          ...solve("tree-height"),
          predict("binary-search-tree"),
        ],
      },
      {
        title: "Heaps",
        text: "A heap is ordered only along its paths. That is enough to always find the smallest element.",
        tasks: [...watch("binary-heap"), ...solve("heap-insert"), predict("binary-heap")],
      },
      {
        title: "Hashing and tries",
        text: "Hash tables find a key without comparing it with the others, as long as collisions stay rare. Tries share the prefixes of words.",
        tasks: [...watch("hash-table", "trie"), ...solve("hash-collisions")],
      },
      {
        title: "Range queries",
        text: "Segment trees and Fenwick trees store partial results, so that a change and a query both touch only a few nodes.",
        tasks: watch("segment-tree", "fenwick-tree"),
      },
    ],
  },
  {
    id: "correctness",
    title: "Algorithm correctness",
    description: "Prove that an algorithm works, and refute one that does not.",
    objectives: [
      "State an invariant and check its three phases",
      "Use exchange and cut arguments",
      "Find small counterexamples",
    ],
    prerequisites: ["sorting-and-searching"],
    modules: [
      {
        title: "Loop invariants",
        text: "An invariant holds before the loop, survives every round, and says something useful at the end. The correctness page checks it on every step of a real run.",
        tasks: [...watch("insertion-sort", "binary-search"), ...solve("break-binary-search")],
      },
      {
        title: "Exchange arguments",
        text: "Turn any optimal solution into the greedy one without making it worse.",
        tasks: [...watch("interval-scheduling", "minimize-lateness"), manual("topological-sort")],
      },
      {
        title: "Refuting a claim",
        text: "One input is enough to show that a rule is wrong. A small one also shows why.",
        tasks: [refute("coins"), refute("unsorted-search"), refute("fewest-edges")],
      },
      {
        title: "Duality as a proof",
        text: "A flow and a cut of the same size prove each other optimal. No further argument is needed.",
        tasks: [
          ...watch("edmonds-karp", "bipartite-matching"),
          ...solve("maximum-flow-value", "minimum-cut"),
        ],
      },
    ],
  },
  {
    id: "interviews",
    title: "Interview preparation",
    description: "The patterns that come up most, with practice under your own explanation.",
    objectives: [
      "Recognize the pattern behind a problem statement",
      "State time and space without hesitation",
      "Explain an algorithm while it runs",
    ],
    prerequisites: ["sorting-and-searching", "graph-traversal", "dynamic-programming"],
    modules: [
      {
        title: "Arrays and searching",
        text: "Binary search on a condition, selection and running sums cover a large share of array questions.",
        tasks: [
          ...watch("lower-bound", "quick-select", "maximum-subarray", "count-inversions"),
          ...solve("search-worst-case"),
        ],
      },
      {
        title: "Strings",
        text: "Know why naive matching can be slow, and what the prefix function remembers.",
        tasks: [
          ...watch("naive-string-matching", "knuth-morris-pratt", "z-algorithm"),
          ...solve("find-every-match", "prefix-function"),
        ],
      },
      {
        title: "Backtracking",
        text: "Choose, explore, undo. The art is to give up on a branch as early as possible.",
        tasks: [
          ...watch("subset-generation", "permutation-generation", "n-queens", "sudoku"),
          ...solve("complete-the-queens", "count-the-search-tree"),
        ],
      },
      {
        title: "Graphs under pressure",
        text: "Say which traversal you need before you write it. Then state what you store for each vertex.",
        tasks: [manual("bfs"), manual("dijkstra"), ...solve("count-components")],
      },
      {
        title: "Dynamic programming in words",
        text: "Say what a cell means in one sentence. If that is hard, the state is not right yet.",
        tasks: [
          ...watch("rod-cutting", "partition-equal-subset-sum"),
          manual("longest-common-subsequence"),
        ],
      },
    ],
  },
];
export const getPath = (id: string) => PATHS.find((p) => p.id === id);

export type Done = Pick<
  Overview,
  "completed" | "executed" | "predicted" | "manual" | "refuted" | "benchmarks"
>;
export function isTaskDone(task: Task, done: Done): boolean {
  switch (task.kind) {
    case "watch":
      return done.executed.has(task.algorithm);
    case "challenge":
      return done.completed.has(task.id);
    case "predict":
      return done.predicted.has(task.algorithm);
    case "manual":
      return done.manual.has(task.algorithm);
    case "counterexample":
      return done.refuted.has(task.problem);
    case "benchmark":
      return done.benchmarks > 0;
  }
}
export interface PathProgress {
  readonly done: number;
  readonly total: number;
  /** The first module with something left to do. */
  readonly next: number | null;
}
export function pathProgress(path: LearningPath, done: Done): PathProgress {
  const tasks = path.modules.flatMap((m) => m.tasks);
  const next = path.modules.findIndex((m) => m.tasks.some((t) => !isTaskDone(t, done)));
  return {
    done: tasks.filter((t) => isTaskDone(t, done)).length,
    total: tasks.length,
    next: next === -1 ? null : next,
  };
}
/** Where to go on: a path that was started, otherwise the first one that is open. */
export function suggestPath(done: Done): LearningPath | undefined {
  const states = PATHS.map((path) => ({ path, ...pathProgress(path, done) }));
  return (
    states
      .filter((s) => s.done > 0 && s.next !== null)
      .sort((a, b) => b.done / b.total - a.done / a.total)[0] ?? states.find((s) => s.next !== null)
  )?.path;
}
