/** "Which algorithm should I use?" as a list of rules. The first rule that matches decides. */
import { getEntry, type AlgorithmId } from "@/algorithms/catalog";

export type Answers = Readonly<Record<string, string>>;

export interface GuideQuestion {
  readonly id: string;
  readonly text: string;
  readonly options: readonly (readonly [value: string, label: string])[];
  /** Left out when an earlier answer makes the question pointless. */
  readonly when?: (answers: Answers) => boolean;
}
export interface Recommendation {
  readonly algorithm: AlgorithmId;
  readonly reason: string;
  readonly assumptions: readonly string[];
  readonly alternatives: readonly (readonly [AlgorithmId, string])[];
  /** Well-known choices that do not fit these answers. */
  readonly unsuitable: readonly (readonly [AlgorithmId, string])[];
}
interface Rule extends Recommendation {
  readonly when: (answers: Answers) => boolean;
}
export interface Guide {
  readonly id: string;
  readonly title: string;
  readonly questions: readonly GuideQuestion[];
  readonly rules: readonly Rule[];
}

const always = () => true;
const is =
  (key: string, ...values: readonly string[]) =>
  (a: Answers) =>
    values.includes(a[key] ?? "");
const all =
  (...tests: readonly ((a: Answers) => boolean)[]) =>
  (a: Answers) =>
    tests.every((test) => test(a));

const graphs: Guide = {
  id: "graphs",
  title: "A graph problem",
  questions: [
    {
      id: "goal",
      text: "What do you want to find out?",
      options: [
        ["path", "Shortest paths from one vertex"],
        ["pair", "The shortest path between two given vertices"],
        ["all", "Shortest paths between all pairs"],
        ["tree", "The cheapest way to connect everything"],
        ["reach", "What can be reached, or the connected parts"],
        ["order", "An order that respects dependencies"],
        ["cycle", "Whether there is a cycle"],
        ["strong", "Groups that can all reach each other along directed edges"],
        ["two", "Whether the vertices can be split into two sides"],
      ],
    },
    {
      id: "weights",
      text: "What do the edge weights look like?",
      options: [
        ["none", "No weights, or all equal"],
        ["binary", "Only 0 and 1"],
        ["positive", "Different, but never negative"],
        ["negative", "Some are negative"],
      ],
      when: is("goal", "path", "pair", "all"),
    },
    {
      id: "estimate",
      text: "Can you estimate the remaining distance without ever guessing too high?",
      options: [
        ["yes", "Yes, for example on a map or a grid"],
        ["no", "No"],
      ],
      when: all(is("goal", "pair"), is("weights", "none", "positive")),
    },
    {
      id: "density",
      text: "How many edges are there?",
      options: [
        ["sparse", "Few, closer to the number of vertices"],
        ["dense", "Many, closer to all possible pairs"],
      ],
      when: is("goal", "tree", "all"),
    },
    {
      id: "growing",
      text: "Are edges added while you keep asking?",
      options: [
        ["yes", "Yes"],
        ["no", "No, the graph is complete"],
      ],
      when: is("goal", "reach"),
    },
  ],
  rules: [
    {
      when: all(
        is("goal", "all"),
        is("weights", "none", "binary", "positive"),
        is("density", "sparse"),
      ),
      algorithm: "dijkstra",
      reason:
        "Running it once from every vertex follows only edges that exist, which usually beats a cubic algorithm on a sparse graph.",
      assumptions: ["No weight is negative.", "It is run V times, once per start vertex."],
      alternatives: [
        [
          "floyd-warshall",
          "Much shorter to write, and a good choice up to a few hundred vertices.",
        ],
        ["bfs", "Enough when all edges count the same. Run it once per vertex."],
      ],
      unsuitable: [["prim", "It finds a tree with a small total weight, not shortest paths."]],
    },
    {
      when: is("goal", "all"),
      algorithm: "floyd-warshall",
      reason:
        "It computes all pairs in three nested loops, accepts negative weights, and its cost does not depend on the number of edges.",
      assumptions: [
        "There is no negative cycle. If there is one, the algorithm reports it.",
        "A table with V² entries fits into memory.",
      ],
      alternatives: [
        ["bellman-ford", "With negative weights and few edges, one run per vertex can be cheaper."],
      ],
      unsuitable: [["dijkstra", "It is not correct when weights are negative."]],
    },
    {
      when: is("weights", "negative"),
      algorithm: "bellman-ford",
      reason: "It stays correct with negative weights and detects negative cycles.",
      assumptions: ["No negative cycle can be reached. Otherwise no shortest path exists."],
      alternatives: [
        ["floyd-warshall", "Useful if you also need the distances between all other pairs."],
      ],
      unsuitable: [
        [
          "dijkstra",
          "It makes vertices final too early when a negative edge can still improve them.",
        ],
        ["bfs", "It ignores weights."],
      ],
    },
    {
      when: is("weights", "binary"),
      algorithm: "zero-one-bfs",
      reason: "A double-ended queue replaces the priority queue, so the running time is linear.",
      assumptions: ["Every weight is 0 or 1."],
      alternatives: [
        ["dijkstra", "Also correct, with a logarithmic factor for the priority queue."],
      ],
      unsuitable: [["bfs", "It would count an edge of weight 0 like one of weight 1."]],
    },
    {
      when: all(is("goal", "pair"), is("estimate", "yes")),
      algorithm: "a-star",
      reason:
        "The estimate steers the search toward the target, so it usually looks at fewer vertices and still finds a shortest path.",
      assumptions: [
        "The estimate never exceeds the real remaining distance.",
        "No weight is negative.",
      ],
      alternatives: [
        ["dijkstra", "The same search without an estimate."],
        ["bidirectional-bfs", "An option without weights when no estimate is available."],
      ],
      unsuitable: [["dfs", "The first path it finds can be much longer than necessary."]],
    },
    {
      when: all(is("goal", "pair"), is("weights", "none")),
      algorithm: "bidirectional-bfs",
      reason:
        "Two searches from both ends each cover about half of the distance, which often visits far fewer vertices than one search.",
      assumptions: ["Both ends are known.", "Edges can be followed backward."],
      alternatives: [["bfs", "Simpler, and enough for small graphs."]],
      unsuitable: [["dfs", "It does not find shortest paths."]],
    },
    {
      when: is("weights", "none"),
      algorithm: "bfs",
      reason: "It reaches vertices in the order of their distance, so it needs no priority queue.",
      assumptions: ["Every edge counts the same."],
      alternatives: [["dijkstra", "Needed as soon as weights differ."]],
      unsuitable: [["dfs", "It can reach a vertex on a detour first."]],
    },
    {
      when: is("weights", "positive"),
      algorithm: "dijkstra",
      reason: "It settles vertices by distance and looks at every edge only once per direction.",
      assumptions: ["No weight is negative."],
      alternatives: [["a-star", "Faster toward a single target if you have a good estimate."]],
      unsuitable: [
        ["bfs", "It minimizes the number of edges, not their weight."],
        ["prim", "A minimum spanning tree does not contain shortest paths in general."],
      ],
    },
    {
      when: all(is("goal", "tree"), is("density", "dense")),
      algorithm: "prim",
      reason: "It grows one tree and never has to sort all edges, which helps when there are many.",
      assumptions: ["The graph is undirected.", "A disconnected graph gets one tree per part."],
      alternatives: [["kruskal", "Just as correct. A good fit if the edges are already sorted."]],
      unsuitable: [["dijkstra", "It minimizes distances from one vertex, not the total weight."]],
    },
    {
      when: is("goal", "tree"),
      algorithm: "kruskal",
      reason: "With few edges, sorting them is cheap, and Union-Find finds cycles almost for free.",
      assumptions: ["The graph is undirected.", "A disconnected graph gets one tree per part."],
      alternatives: [["prim", "Just as correct. A good fit for dense graphs."]],
      unsuitable: [["dijkstra", "It minimizes distances from one vertex, not the total weight."]],
    },
    {
      when: all(is("goal", "reach"), is("growing", "yes")),
      algorithm: "union-find",
      reason: "It merges parts as edges arrive and answers each question in almost constant time.",
      assumptions: ["Edges are undirected and are never removed."],
      alternatives: [["connected-components", "Simpler if the graph does not change."]],
      unsuitable: [["dfs", "It would have to start over after every new edge."]],
    },
    {
      when: is("goal", "reach"),
      algorithm: "connected-components",
      reason: "One traversal per part labels every vertex in linear time.",
      assumptions: ["Edges are undirected."],
      alternatives: [
        ["bfs", "Enough to see what one start vertex can reach."],
        ["dfs", "Also enough for one start vertex, with a few lines of recursive code."],
      ],
      unsuitable: [["dijkstra", "Distances are not needed here."]],
    },
    {
      when: is("goal", "order"),
      algorithm: "topological-sort",
      reason: "It places a vertex as soon as everything it depends on has been placed.",
      assumptions: [
        "The graph is directed.",
        "It has no cycle. If it has one, the algorithm finds it.",
      ],
      alternatives: [
        ["dfs", "The reversed order in which vertices are completed is a valid order as well."],
      ],
      unsuitable: [["bfs", "Its order follows distances, not dependencies."]],
    },
    {
      when: is("goal", "cycle"),
      algorithm: "cycle-detection",
      reason:
        "A depth-first search notices an edge back into the path it is on, which closes a cycle.",
      assumptions: [
        "In an undirected graph, going straight back along the same edge does not count.",
      ],
      alternatives: [
        ["union-find", "Works for undirected graphs, edge by edge."],
        ["topological-sort", "For directed graphs it gets stuck exactly when there is a cycle."],
      ],
      unsuitable: [["bellman-ford", "It only looks for cycles with a negative total weight."]],
    },
    {
      when: is("goal", "strong"),
      algorithm: "tarjan",
      reason: "It finds all strongly connected components in a single depth-first search.",
      assumptions: ["The graph is directed."],
      alternatives: [
        ["kosaraju", "Two simple searches. Easier to remember, with the same complexity."],
      ],
      unsuitable: [["connected-components", "It ignores the direction of the edges."]],
    },
    {
      when: always,
      algorithm: "bipartite-check",
      reason:
        "It colors neighbors alternately. A conflict proves that there is a cycle of odd length.",
      assumptions: ["Edges are undirected."],
      alternatives: [["dfs", "The same coloring works with a depth-first search."]],
      unsuitable: [["connected-components", "It finds separate parts, not two sides."]],
    },
  ],
};

const sorting: Guide = {
  id: "sorting",
  title: "Sorting",
  questions: [
    {
      id: "values",
      text: "What are you sorting?",
      options: [
        ["any", "Anything that can be compared"],
        ["small", "Whole numbers from a small range"],
        ["digits", "Whole numbers with few digits, from a large range"],
      ],
    },
    {
      id: "size",
      text: "How many values are there?",
      options: [
        ["few", "A few dozen at most"],
        ["many", "Many"],
      ],
      when: is("values", "any"),
    },
    {
      id: "order",
      text: "Is the data almost sorted already?",
      options: [
        ["yes", "Yes, most values are near their place"],
        ["no", "No, or unknown"],
      ],
      when: is("values", "any"),
    },
    {
      id: "stable",
      text: "Do equal values have to keep their order?",
      options: [
        ["yes", "Yes"],
        ["no", "No"],
      ],
      when: all(is("values", "any"), is("size", "many"), is("order", "no")),
    },
    {
      id: "priority",
      text: "What matters most?",
      options: [
        ["average", "Speed in the usual case"],
        ["worst", "A guaranteed worst case"],
        ["memory", "A guaranteed worst case with almost no extra memory"],
      ],
      when: all(is("values", "any"), is("size", "many"), is("order", "no"), is("stable", "no")),
    },
  ],
  rules: [
    {
      when: is("values", "small"),
      algorithm: "counting-sort",
      reason:
        "It counts instead of comparing, so the time is linear in the number of values and the range.",
      assumptions: ["The range is not much larger than the number of values."],
      alternatives: [["radix-sort", "Better when the range becomes large."]],
      unsuitable: [["bubble-sort", "It compares pairs and takes quadratic time."]],
    },
    {
      when: is("values", "digits"),
      algorithm: "radix-sort",
      reason:
        "It sorts digit by digit, so the time depends on the number of digits and not on comparisons.",
      assumptions: ["The number of digits is small compared with log n."],
      alternatives: [
        ["counting-sort", "Simpler when the range is small."],
        ["quick-sort", "Often just as good in practice, and it works for all values."],
      ],
      unsuitable: [["selection-sort", "Quadratic for every input."]],
    },
    {
      when: is("order", "yes"),
      algorithm: "insertion-sort",
      reason:
        "Its work is proportional to the number of pairs in the wrong order. Almost sorted data has few of them.",
      assumptions: ["The values really are close to their final positions."],
      alternatives: [["merge-sort", "A safe choice if the data is not as sorted as you think."]],
      unsuitable: [
        ["quick-sort", "With the first or last value as pivot, sorted data is its worst case."],
      ],
    },
    {
      when: is("size", "few"),
      algorithm: "insertion-sort",
      reason:
        "For small arrays its low overhead matters more than its growth. It is also stable and in place.",
      assumptions: ["The array stays small."],
      alternatives: [
        ["selection-sort", "An option if writing is much more expensive than reading."],
      ],
      unsuitable: [["counting-sort", "It only works for whole numbers."]],
    },
    {
      when: is("stable", "yes"),
      algorithm: "merge-sort",
      reason: "It is stable and takes O(n log n) for every input.",
      assumptions: ["There is room for a copy of the array."],
      alternatives: [
        ["insertion-sort", "Stable without extra memory, but only suitable for small arrays."],
      ],
      unsuitable: [
        ["quick-sort", "The usual version is not stable."],
        ["heap-sort", "It is not stable."],
      ],
    },
    {
      when: is("priority", "memory"),
      algorithm: "heap-sort",
      reason: "It takes O(n log n) in the worst case and sorts in place.",
      assumptions: ["Equal values may change their order."],
      alternatives: [["quick-sort", "Usually faster, but without the same guarantee."]],
      unsuitable: [["merge-sort", "It needs a second array."]],
    },
    {
      when: is("priority", "worst"),
      algorithm: "merge-sort",
      reason: "It always splits in the middle, so no input can slow it down.",
      assumptions: ["There is room for a copy of the array."],
      alternatives: [["heap-sort", "The same guarantee without the extra memory."]],
      unsuitable: [["quick-sort", "Its worst case is quadratic."]],
    },
    {
      when: always,
      algorithm: "quick-sort",
      reason: "It usually does little work per comparison and uses the memory cache well.",
      assumptions: [
        "The pivot is chosen at random or as a median of three.",
        "A rare slow run is acceptable.",
      ],
      alternatives: [
        ["merge-sort", "If you need a guarantee or a stable order."],
        ["heap-sort", "If you need a guarantee without extra memory."],
      ],
      unsuitable: [["bubble-sort", "Quadratic, and it moves values only one position at a time."]],
    },
  ],
};

const searching: Guide = {
  id: "searching",
  title: "Searching",
  questions: [
    {
      id: "goal",
      text: "What are you looking for?",
      options: [
        ["value", "One particular value"],
        ["position", "The first position of a value, or where it would belong"],
        ["rank", "The k-th smallest value"],
        ["prefix", "All words that start with given letters"],
        ["extreme", "Again and again the smallest or largest value"],
      ],
    },
    {
      id: "sorted",
      text: "Is the data sorted?",
      options: [
        ["yes", "Yes"],
        ["no", "No"],
      ],
      when: is("goal", "value", "position"),
    },
    {
      id: "often",
      text: "How will you search?",
      options: [
        ["once", "Once or a few times"],
        ["often", "Very often, and the data may change"],
      ],
      when: is("goal", "value"),
    },
    {
      id: "ordered",
      text: "Do you also need the values in order, for example the next larger one?",
      options: [
        ["yes", "Yes"],
        ["no", "No"],
      ],
      when: all(is("goal", "value"), is("often", "often")),
    },
  ],
  rules: [
    {
      when: is("goal", "prefix"),
      algorithm: "trie",
      reason:
        "Words with the same beginning share a path, so the cost depends on the prefix and not on the number of words.",
      assumptions: ["Memory for one node per different prefix is available."],
      alternatives: [
        [
          "binary-search",
          "In a sorted list, all words with the same prefix stand next to each other.",
        ],
      ],
      unsuitable: [["hash-table", "Hashing destroys the order and cannot look up prefixes."]],
    },
    {
      when: is("goal", "rank"),
      algorithm: "quick-select",
      reason:
        "It partitions like quick sort but continues on one side only, which takes linear time on average.",
      assumptions: [
        "The array may be reordered.",
        "A random pivot keeps the quadratic worst case unlikely.",
      ],
      alternatives: [
        ["binary-heap", "Useful if the values arrive one by one."],
        ["merge-sort", "Sort once if you need many different ranks."],
      ],
      unsuitable: [["binary-search", "It needs a sorted array."]],
    },
    {
      when: is("goal", "extreme"),
      algorithm: "binary-heap",
      reason: "It gives the smallest value at once and takes O(log n) to insert or remove.",
      assumptions: ["Only one end of the order is needed."],
      alternatives: [["avl-tree", "If you need both ends or other positions as well."]],
      unsuitable: [["linear-search", "It would read all values every time."]],
    },
    {
      when: all(is("goal", "value"), is("often", "often"), is("ordered", "yes")),
      algorithm: "avl-tree",
      reason:
        "It stays balanced, so searching, inserting and deleting take O(log n), and the order is kept.",
      assumptions: ["The keys can be compared."],
      alternatives: [
        ["binary-search-tree", "Simpler, but sorted input turns it into a list."],
        ["binary-search", "Enough if the data never changes."],
      ],
      unsuitable: [["hash-table", "It does not know the order of the keys."]],
    },
    {
      when: all(is("goal", "value"), is("often", "often")),
      algorithm: "hash-table",
      reason: "It finds, inserts and deletes in constant time on average.",
      assumptions: [
        "The hash function spreads the keys well.",
        "The table grows when it fills up.",
      ],
      alternatives: [["avl-tree", "If you need a guarantee or the order of the keys."]],
      unsuitable: [["linear-search", "Too slow when repeated often."]],
    },
    {
      when: all(is("goal", "position"), is("sorted", "yes")),
      algorithm: "lower-bound",
      reason:
        "It finds the first value that is not smaller than the target, even among duplicates.",
      assumptions: ["The array is sorted and allows access by index."],
      alternatives: [["upper-bound", "For the position after the last copy."]],
      unsuitable: [["binary-search", "With duplicates, it may return any of them."]],
    },
    {
      when: is("sorted", "yes"),
      algorithm: "binary-search",
      reason: "Each comparison removes half of the remaining values.",
      assumptions: ["The array is sorted and allows access by index."],
      alternatives: [
        ["jump-search", "If moving backward is expensive."],
        ["linear-search", "Just as good for very short arrays."],
      ],
      unsuitable: [["hash-table", "Building it takes longer than a few binary searches."]],
    },
    {
      when: always,
      algorithm: "linear-search",
      reason:
        "Without any order, every value may have to be checked. For a few searches, sorting first does not pay off.",
      assumptions: ["You only search a few times."],
      alternatives: [["binary-search", "After sorting, if you search more often."]],
      unsuitable: [["binary-search", "On unsorted data it can miss a value that is there."]],
    },
  ],
};

const optimization: Guide = {
  id: "optimization",
  title: "An optimization problem",
  questions: [
    {
      id: "problem",
      text: "Which of these is closest to your problem?",
      options: [
        ["pack", "Fill a limited capacity with valuable items"],
        ["pay", "Reach an amount with as few coins as possible"],
        ["sum", "Reach an exact sum with some of the given numbers"],
        ["plan", "Choose or arrange intervals in time"],
        ["text", "Compare two texts"],
        ["sequence", "Find the best part of a sequence"],
        ["grid", "Cross a grid"],
        ["compress", "Encode text with few bits"],
        ["cache", "Decide what to keep in a small memory"],
      ],
    },
    {
      id: "cut",
      text: "Can items be cut into parts?",
      options: [
        ["yes", "Yes, like gold dust"],
        ["no", "No, take it or leave it"],
      ],
      when: is("problem", "pack"),
    },
    {
      id: "plan",
      text: "What should the plan achieve?",
      options: [
        ["count", "Contain as many intervals as possible"],
        ["value", "Have the largest total value"],
        ["rooms", "Run all of them with as few rooms as possible"],
        ["late", "Finish jobs with the smallest maximum delay"],
      ],
      when: is("problem", "plan"),
    },
    {
      id: "text",
      text: "What do you want to know about the texts?",
      options: [
        ["common", "What they have in common"],
        ["edits", "How many edits turn one into the other"],
      ],
      when: is("problem", "text"),
    },
    {
      id: "part",
      text: "Which part are you looking for?",
      options: [
        ["rising", "The longest rising selection, gaps allowed"],
        ["block", "The connected block with the largest sum"],
        ["apart", "The largest sum without neighbors"],
      ],
      when: is("problem", "sequence"),
    },
    {
      id: "grid",
      text: "What do you want to know about the grid?",
      options: [
        ["count", "How many ways there are"],
        ["cost", "The cheapest way, moving only right and down"],
      ],
      when: is("problem", "grid"),
    },
  ],
  rules: [
    {
      when: is("cut", "yes"),
      algorithm: "fractional-knapsack",
      reason:
        "Taking the best ratio of value to weight first is optimal when the last item can be cut.",
      assumptions: ["Any fraction of an item can be taken and is worth the same fraction."],
      alternatives: [["knapsack", "Needed as soon as items are indivisible."]],
      unsuitable: [["subset-sum", "It ignores values."]],
    },
    {
      when: is("problem", "pack"),
      algorithm: "knapsack",
      reason:
        "It compares taking and leaving each item for every capacity, so no combination is missed.",
      assumptions: [
        "Weights are whole numbers.",
        "The capacity is moderate, because the table grows with it.",
      ],
      alternatives: [["subset-sum", "If weight and value are the same."]],
      unsuitable: [
        [
          "fractional-knapsack",
          "Its greedy rule can leave space that a better selection would use.",
        ],
      ],
    },
    {
      when: is("problem", "pay"),
      algorithm: "coin-change",
      reason: "It finds the optimum for every set of coins.",
      assumptions: ["The amount is a moderate whole number."],
      alternatives: [["bfs", "Amounts as vertices and coins as edges give the same answer."]],
      unsuitable: [["knapsack", "It uses every item at most once."]],
    },
    {
      when: is("problem", "sum"),
      algorithm: "subset-sum",
      reason:
        "It records which sums are possible with the first numbers and extends them one number at a time.",
      assumptions: ["The numbers are nonnegative integers.", "The target is moderate."],
      alternatives: [["knapsack", "If you want to come as close as possible without going over."]],
      unsuitable: [["coin-change", "It may use a number several times."]],
    },
    {
      when: is("plan", "count"),
      algorithm: "interval-scheduling",
      reason:
        "Choosing the earliest end leaves the most room, and an exchange argument proves that this is optimal.",
      assumptions: ["All intervals are worth the same."],
      alternatives: [
        ["weighted-interval-scheduling", "Needed when intervals have different values."],
      ],
      unsuitable: [["interval-partitioning", "It keeps all intervals and uses several rooms."]],
    },
    {
      when: is("plan", "value"),
      algorithm: "weighted-interval-scheduling",
      reason: "For each interval it compares the best plan with it and without it.",
      assumptions: ["The intervals are known in advance."],
      alternatives: [["interval-scheduling", "Simpler when all values are equal."]],
      unsuitable: [
        ["interval-scheduling", "With different values, the earliest end can be a bad choice."],
      ],
    },
    {
      when: is("plan", "rooms"),
      algorithm: "interval-partitioning",
      reason:
        "It opens a new room only when all others are in use, so it needs exactly as many as overlap at once.",
      assumptions: ["Every interval has to take place."],
      alternatives: [
        ["interval-scheduling", "If there is a single room and some intervals may be dropped."],
      ],
      unsuitable: [["weighted-interval-scheduling", "It drops intervals."]],
    },
    {
      when: is("plan", "late"),
      algorithm: "minimize-lateness",
      reason: "Working in the order of deadlines minimizes the maximum delay.",
      assumptions: [
        "One job runs at a time, without interruption.",
        "All jobs are available from the start.",
      ],
      alternatives: [["topological-sort", "If jobs depend on each other."]],
      unsuitable: [["interval-scheduling", "Jobs have no fixed start time here."]],
    },
    {
      when: is("text", "common"),
      algorithm: "longest-common-subsequence",
      reason:
        "It finds the longest sequence of letters that appears in both texts in the same order.",
      assumptions: ["A table of the size of both texts fits into memory."],
      alternatives: [["edit-distance", "If you care about the changes instead."]],
      unsuitable: [["longest-increasing-subsequence", "It works on one sequence of numbers."]],
    },
    {
      when: is("text", "edits"),
      algorithm: "edit-distance",
      reason:
        "It computes the smallest number of insertions, deletions and replacements, and shows them.",
      assumptions: ["Each edit costs the same."],
      alternatives: [["longest-common-subsequence", "Equivalent if replacing is not allowed."]],
      unsuitable: [["trie", "It finds exact words and prefixes."]],
    },
    {
      when: is("part", "rising"),
      algorithm: "longest-increasing-subsequence",
      reason: "For every position it stores the longest rising selection that ends there.",
      assumptions: ["Quadratic time is acceptable. A faster version with binary search exists."],
      alternatives: [
        ["longest-common-subsequence", "Compare the sequence with its sorted version."],
      ],
      unsuitable: [["maximum-subarray", "It does not allow gaps."]],
    },
    {
      when: is("part", "block"),
      algorithm: "maximum-subarray",
      reason: "It compares the best block on the left, on the right and across the middle.",
      assumptions: ["Negative numbers are allowed. Without them, the whole array is the answer."],
      alternatives: [["house-robber", "If the chosen values must not be neighbors."]],
      unsuitable: [["longest-increasing-subsequence", "It looks at order, not at sums."]],
    },
    {
      when: is("part", "apart"),
      algorithm: "house-robber",
      reason: "For each position it compares taking the value with skipping it.",
      assumptions: ["Only direct neighbors exclude each other."],
      alternatives: [
        ["weighted-interval-scheduling", "The same idea for intervals of any length."],
      ],
      unsuitable: [["maximum-subarray", "It takes a connected block."]],
    },
    {
      when: is("grid", "count"),
      algorithm: "unique-paths",
      reason: "The number of ways to a cell is the sum of the ways to the cells before it.",
      assumptions: ["Moves go only right and down."],
      alternatives: [["a-star", "If you need one short way and all directions are allowed."]],
      unsuitable: [["dfs", "Trying every path takes exponential time."]],
    },
    {
      when: is("grid", "cost"),
      algorithm: "minimum-path-sum",
      reason: "Each cell only needs the cheaper of the cells above and to the left.",
      assumptions: ["Moves go only right and down."],
      alternatives: [["dijkstra", "If all directions are allowed and costs are not negative."]],
      unsuitable: [["bfs", "It ignores the costs."]],
    },
    {
      when: is("problem", "compress"),
      algorithm: "huffman-coding",
      reason:
        "Frequent letters get short codes, and no code for single letters is shorter in total.",
      assumptions: ["The frequencies are known.", "The decoder knows the code table."],
      alternatives: [["trie", "The code itself is a tree of this kind."]],
      unsuitable: [["hash-table", "It stores data but does not compress it."]],
    },
    {
      when: always,
      algorithm: "offline-caching",
      reason: "Evicting what is needed last gives the fewest misses.",
      assumptions: [
        "All requests are known in advance. In practice, this is a benchmark for other strategies.",
      ],
      alternatives: [["queue", "First in, first out needs no knowledge of the future."]],
      unsuitable: [["binary-heap", "On its own it does not decide what to evict."]],
    },
  ],
};

export const GUIDES = [graphs, sorting, searching, optimization];

export const openQuestions = (guide: Guide, answers: Answers): GuideQuestion[] =>
  guide.questions.filter((q) => q.when?.(answers) ?? true);

/** Answers to questions that no longer apply are dropped. */
export function answerQuestion(
  guide: Guide,
  answers: Answers,
  question: string,
  value: string,
): Answers {
  let next: Answers = {};
  const given: Answers = { ...answers, [question]: value };
  for (const q of guide.questions) {
    const a = given[q.id];
    if (a !== undefined && (q.when?.(next) ?? true)) next = { ...next, [q.id]: a };
  }
  return next;
}

/** Null until every open question has been answered. */
export function recommend(
  guide: Guide,
  answers: Answers,
): (Recommendation & { readonly time: string; readonly space: string }) | null {
  if (openQuestions(guide, answers).some((q) => answers[q.id] === undefined)) return null;
  const rule = guide.rules.find((r) => r.when(answers));
  if (!rule) return null;
  const { time, space } = getEntry(rule.algorithm);
  return { ...rule, time, space };
}
