import type { AlgorithmId, AlgorithmModule } from "@/types/algorithm";

const graph = () => import("./graph");
const sorting = () => import("./sorting");
const searching = () => import("./searching");
const dynamic = () => import("./dynamic-programming");
const greedy = () => import("./greedy");
const divide = () => import("./divide-and-conquer");
const strings = () => import("./strings");
const backtracking = () => import("./backtracking");
const structures = () => import("./data-structures");

/** One chunk per category, fetched when one of its algorithms is opened. */
const LOADERS: Readonly<Record<AlgorithmId, () => Promise<AlgorithmModule>>> = {
  bfs: () => graph().then((m) => m.bfs),
  dfs: () => graph().then((m) => m.dfs),
  "bidirectional-bfs": () => graph().then((m) => m.bidirectionalBfs),
  "zero-one-bfs": () => graph().then((m) => m.zeroOneBfs),
  dijkstra: () => graph().then((m) => m.dijkstra),
  "bellman-ford": () => graph().then((m) => m.bellmanFord),
  "floyd-warshall": () => graph().then((m) => m.floydWarshall),
  "a-star": () => graph().then((m) => m.aStar),
  prim: () => graph().then((m) => m.prim),
  kruskal: () => graph().then((m) => m.kruskal),
  "connected-components": () => graph().then((m) => m.connectedComponents),
  "bipartite-check": () => graph().then((m) => m.bipartiteCheck),
  "cycle-detection": () => graph().then((m) => m.cycleDetection),
  "topological-sort": () => graph().then((m) => m.topologicalSort),
  kosaraju: () => graph().then((m) => m.kosaraju),
  tarjan: () => graph().then((m) => m.tarjan),
  boruvka: () => graph().then((m) => m.boruvka),
  "dag-shortest-path": () => graph().then((m) => m.dagShortestPath),
  "edmonds-karp": () => graph().then((m) => m.edmondsKarp),
  "bipartite-matching": () => graph().then((m) => m.bipartiteMatching),

  "bubble-sort": () => sorting().then((m) => m.bubbleSort),
  "selection-sort": () => sorting().then((m) => m.selectionSort),
  "insertion-sort": () => sorting().then((m) => m.insertionSort),
  "merge-sort": () => sorting().then((m) => m.mergeSort),
  "quick-sort": () => sorting().then((m) => m.quickSort),
  "heap-sort": () => sorting().then((m) => m.heapSort),
  "counting-sort": () => sorting().then((m) => m.countingSort),
  "radix-sort": () => sorting().then((m) => m.radixSort),

  "linear-search": () => searching().then((m) => m.linearSearch),
  "binary-search": () => searching().then((m) => m.binarySearch),
  "lower-bound": () => searching().then((m) => m.lowerBound),
  "upper-bound": () => searching().then((m) => m.upperBound),
  "jump-search": () => searching().then((m) => m.jumpSearch),

  fibonacci: () => dynamic().then((m) => m.fibonacci),
  "climbing-stairs": () => dynamic().then((m) => m.climbingStairs),
  "house-robber": () => dynamic().then((m) => m.houseRobber),
  knapsack: () => dynamic().then((m) => m.knapsack),
  "longest-common-subsequence": () => dynamic().then((m) => m.longestCommonSubsequence),
  "longest-increasing-subsequence": () => dynamic().then((m) => m.longestIncreasingSubsequence),
  "edit-distance": () => dynamic().then((m) => m.editDistance),
  "coin-change": () => dynamic().then((m) => m.coinChange),
  "subset-sum": () => dynamic().then((m) => m.subsetSum),
  "unique-paths": () => dynamic().then((m) => m.uniquePaths),
  "minimum-path-sum": () => dynamic().then((m) => m.minimumPathSum),
  "weighted-interval-scheduling": () => dynamic().then((m) => m.weightedIntervalScheduling),
  "unbounded-knapsack": () => dynamic().then((m) => m.unboundedKnapsack),
  "rod-cutting": () => dynamic().then((m) => m.rodCutting),
  "partition-equal-subset-sum": () => dynamic().then((m) => m.partitionEqualSubsetSum),
  "matrix-chain-multiplication": () => dynamic().then((m) => m.matrixChainMultiplication),
  "longest-palindromic-subsequence": () => dynamic().then((m) => m.longestPalindromicSubsequence),

  "interval-scheduling": () => greedy().then((m) => m.intervalScheduling),
  "interval-partitioning": () => greedy().then((m) => m.intervalPartitioning),
  "fractional-knapsack": () => greedy().then((m) => m.fractionalKnapsack),
  "huffman-coding": () => greedy().then((m) => m.huffmanCoding),
  "minimize-lateness": () => greedy().then((m) => m.minimizeLateness),
  "offline-caching": () => greedy().then((m) => m.offlineCaching),

  "quick-select": () => divide().then((m) => m.quickSelect),
  "count-inversions": () => divide().then((m) => m.countInversions),
  "maximum-subarray": () => divide().then((m) => m.maximumSubarray),

  "naive-string-matching": () => strings().then((m) => m.naiveStringMatching),
  "knuth-morris-pratt": () => strings().then((m) => m.knuthMorrisPratt),
  "z-algorithm": () => strings().then((m) => m.zAlgorithm),

  "subset-generation": () => backtracking().then((m) => m.subsetGeneration),
  "permutation-generation": () => backtracking().then((m) => m.permutationGeneration),
  "n-queens": () => backtracking().then((m) => m.nQueens),
  sudoku: () => backtracking().then((m) => m.sudoku),

  stack: () => structures().then((m) => m.stack),
  queue: () => structures().then((m) => m.queue),
  "linked-list": () => structures().then((m) => m.linkedList),
  "doubly-linked-list": () => structures().then((m) => m.doublyLinkedList),
  deque: () => structures().then((m) => m.deque),
  "binary-search-tree": () => structures().then((m) => m.binarySearchTree),
  "avl-tree": () => structures().then((m) => m.avlTree),
  "red-black-tree": () => structures().then((m) => m.redBlackTree),
  "segment-tree": () => structures().then((m) => m.segmentTree),
  "fenwick-tree": () => structures().then((m) => m.fenwickTree),
  "binary-heap": () => structures().then((m) => m.binaryHeap),
  trie: () => structures().then((m) => m.trie),
  "hash-table": () => structures().then((m) => m.hashTable),
  "union-find": () => structures().then((m) => m.unionFind),
};

export function loadAlgorithm(id: AlgorithmId): Promise<AlgorithmModule> {
  return LOADERS[id]();
}
