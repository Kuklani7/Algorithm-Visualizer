import type { AlgorithmId } from "@/types/algorithm";

export interface AlgorithmContent {
  readonly problem: string;
  readonly intuition: string;
  readonly steps: readonly string[];
  readonly timeAnalysis: string;
  readonly spaceAnalysis: string;
  readonly applications: readonly string[];
  readonly advantages: readonly string[];
  readonly limitations: readonly string[];
}

export const ALGORITHM_CONTENT: Readonly<Record<AlgorithmId, AlgorithmContent>> = {
  bfs: {
    problem:
      "Given a graph and a source vertex s, visit every vertex reachable from s and find the fewest edges needed to reach each one.",
    intuition:
      "Picture a ripple spreading from s. It first touches everything one edge away, then everything two edges away, and so on. A queue produces this order: vertices found earlier are always expanded earlier.",
    steps: [
      "Mark s as discovered with distance 0 and add it to an empty queue.",
      "Remove the vertex u at the front of the queue.",
      "For each neighbor v of u that is not yet discovered, mark it discovered, record u as its parent, set its distance to dist[u] + 1, and add it to the back of the queue.",
      "Repeat until the queue is empty. The parent links form a BFS tree of shortest paths.",
    ],
    timeAnalysis:
      "Each reachable vertex enters and leaves the queue once, which costs O(V). Each adjacency list is scanned once, which costs O(E) in total because an undirected edge appears in only two lists. With an adjacency matrix, finding neighbors would raise the total to O(V²).",
    spaceAnalysis:
      "The discovered set, distances, parents and queue each hold at most one entry per vertex. This excludes the graph itself and the history AlgoScope stores for playback.",
    applications: [
      "Shortest paths when every edge has the same cost",
      "Finding everyone within k connections in a social network",
      "Testing whether a graph is bipartite",
      "Finding augmenting paths in the Edmonds–Karp maximum-flow algorithm",
    ],
    advantages: [
      "Finds a path with the fewest edges to every reachable vertex",
      "Finds nearby targets without exploring distant parts of the graph",
      "Needs no recursion, so deep graphs cannot overflow the call stack",
    ],
    limitations: [
      "Does not give shortest paths when edges have different weights",
      "The queue can hold a whole level, which is large in wide graphs",
    ],
  },
  dfs: {
    problem:
      "Given a graph and a source vertex s, visit every vertex reachable from s, exploring each branch completely before starting the next.",
    intuition:
      "Picture walking a maze while unrolling a string. You keep taking new corridors until none are left, then follow the string back to the last junction with an unexplored corridor. The call stack is the string.",
    steps: [
      "Call VISIT(s).",
      "VISIT(u) marks u as discovered and looks at its neighbors in order.",
      "For each neighbor v that is not yet discovered, record u as its parent and call VISIT(v). The call for u pauses until VISIT(v) returns.",
      "When u has no undiscovered neighbors left, mark it completed and return. This is the backtracking step.",
    ],
    timeAnalysis:
      "VISIT is called once per reachable vertex, which costs O(V). Each call scans one adjacency list, which costs O(E) in total. As with BFS, an adjacency matrix would raise this to O(V²).",
    spaceAnalysis:
      "The discovered set and parents need one entry per vertex. The call stack is as deep as the current path, which reaches V on a path-shaped graph. This excludes the graph itself and the history AlgoScope stores for playback.",
    applications: [
      "Detecting cycles",
      "Topologically sorting a directed acyclic graph",
      "Finding strongly connected components, bridges and articulation points",
      "Backtracking searches such as mazes and puzzles",
    ],
    advantages: [
      "The order in which vertices start and finish reveals the graph's structure",
      "Stores only the current path on the stack, which is small in shallow, wide graphs",
      "Short and natural to write recursively",
    ],
    limitations: [
      "The path it finds to a vertex is often not the shortest",
      "Recursion can overflow the call stack on very deep graphs unless an explicit stack is used",
    ],
  },
};

export const COMPARISON: readonly { aspect: string; bfs: string; dfs: string }[] = [
  { aspect: "Data structure", bfs: "FIFO queue", dfs: "Call stack or explicit stack" },
  { aspect: "Order", bfs: "Level by level", dfs: "One branch at a time" },
  { aspect: "Fewest-edge paths", bfs: "Yes", dfs: "Not guaranteed" },
  { aspect: "Time", bfs: "O(V + E)", dfs: "O(V + E)" },
  { aspect: "Auxiliary space", bfs: "O(V)", dfs: "O(V)" },
  {
    aspect: "Memory grows with",
    bfs: "Width of the widest level",
    dfs: "Length of the deepest path",
  },
  {
    aspect: "Choose it for",
    bfs: "Distances and nearby targets",
    dfs: "Cycles, ordering and structure",
  },
];
