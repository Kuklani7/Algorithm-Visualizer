import type { AlgorithmContent } from "./types";

export const GRAPHS = {
  bfs: {
    problem:
      "Given a graph and a source vertex s, visit every vertex reachable from s and find the fewest edges needed to reach each one.",
    intuition:
      "Picture a ripple spreading from s. It first touches everything one edge away, then everything two edges away, and so on. A queue produces this order: vertices found earlier are always expanded earlier.",
    input:
      "A directed or undirected graph and a start vertex. Weights are ignored, because every edge counts as one step.",
    strategy:
      "Keep a queue of discovered vertices. Remove the front vertex, discover its undiscovered neighbors one edge farther away, and add them to the back. Mark a vertex when it is discovered, not when it is removed, so that it enters the queue only once.",
    example: [
      "On the example graph, start at A with distance 0. The queue is [A].",
      "Remove A and discover B, C and D at distance 1. The queue is [B, C, D].",
      "Remove B and discover E and F at distance 2. Remove C: F is known already, so only G is new.",
      "Continue until the queue is empty. H is discovered last, from F, at distance 3.",
    ],
    time: "Each reachable vertex enters and leaves the queue once, which costs O(V). Each adjacency list is scanned once, which costs O(E) in total because an undirected edge appears in only two lists. With an adjacency matrix, finding neighbors would raise the total to O(V²).",
    space:
      "The discovered set, distances, parents and queue each hold at most one entry per vertex. This excludes the graph itself and the history AlgoScope stores for playback.",
    correctness: [
      [
        "Queue invariant",
        "The queue always holds vertices of at most two consecutive distances, d and then d + 1. Vertices therefore leave the queue in order of distance.",
      ],
      [
        "Shortest paths",
        "Suppose v is at true distance d + 1. Its predecessor on a shortest path has distance d and leaves the queue before any vertex of distance d + 1 does, so v is discovered with distance d + 1.",
      ],
    ],
    mistakes: [
      "Marking vertices when they are removed instead of when they are added, which puts duplicates in the queue",
      "Using BFS distances when edges have different weights",
    ],
    edgeCases: [
      "Vertices in another component are never reached",
      "A graph with one vertex finishes after one removal",
    ],
    applications: [
      "Shortest paths when every edge has the same cost",
      "Finding everyone within k connections in a social network",
      "Testing whether a graph is bipartite",
      "Finding augmenting paths in the Edmonds–Karp maximum-flow algorithm",
    ],
  },
  dfs: {
    problem:
      "Given a graph and a source vertex s, visit every vertex reachable from s, exploring each branch completely before starting the next.",
    intuition:
      "Picture walking a maze while unrolling a string. You keep taking new corridors until none are left, then follow the string back to the last junction with an unexplored corridor. The call stack is the string.",
    input: "A directed or undirected graph and a start vertex. Weights are ignored.",
    strategy:
      "Mark the current vertex and call the same procedure on each neighbor that is still undiscovered. When none is left, the call returns, which is the backtracking step.",
    example: [
      "On the example graph, VISIT(A) discovers B first, and VISIT(B) discovers E.",
      "E has no new neighbors, so its call returns to B, which continues with F.",
      "F leads to C, C to G, and G to D and later H.",
      "The order is A, B, E, F, C, G, D, H. Every call has returned by the end.",
    ],
    time: "VISIT is called once per reachable vertex, which costs O(V). Each call scans one adjacency list, which costs O(E) in total. As with BFS, an adjacency matrix would raise this to O(V²).",
    space:
      "The discovered set and parents need one entry per vertex. The call stack is as deep as the current path, which reaches V on a path-shaped graph. This excludes the graph itself and the history AlgoScope stores for playback.",
    correctness: [
      [
        "Everything reachable is visited",
        "Suppose v is reachable but never discovered. On a path from s to v, take the first undiscovered vertex. Its predecessor was visited and looked at all its neighbors, so it would have discovered that vertex, a contradiction.",
      ],
      [
        "Parenthesis structure",
        "The intervals between start and finish of two vertices are either nested or disjoint. Cycle detection, topological sorting and strong components all build on this.",
      ],
    ],
    mistakes: [
      "Forgetting the discovered check, which loops forever on a cycle",
      "Expecting the path that DFS finds to be a shortest one",
    ],
    edgeCases: [
      "Very deep graphs can overflow the call stack; use an explicit stack for them",
      "Vertices in another component are never reached",
    ],
    applications: [
      "Detecting cycles",
      "Topologically sorting a directed acyclic graph",
      "Finding strongly connected components, bridges and articulation points",
      "Backtracking searches such as mazes and puzzles",
    ],
  },
  "bidirectional-bfs": {
    problem: "Find a path with the fewest edges between two given vertices.",
    intuition:
      "Two ripples that start at both ends meet halfway. If every vertex has b neighbors and the distance is d, one search touches about b^d vertices, but two searches of depth d/2 touch only about 2 · b^(d/2).",
    input:
      "A graph, a source and a destination. In a directed graph the second search follows edges backwards.",
    strategy:
      "Keep one frontier per side. Expand one complete level at a time, always from the smaller frontier. Whenever an edge touches a vertex the other side has discovered, it completes a path; keep the shortest one found during that level.",
    example: [
      "Search from A and from H on the example graph.",
      "The side of A discovers B, C and D. The side of H discovers F and G.",
      "The smaller frontier, {F, G}, is expanded next. From F it touches B, which the other side knows, so the halves join into A → B → F → H with 3 edges.",
    ],
    time: "In the worst case both searches together scan every edge a constant number of times. The savings show up in large graphs where the two searches meet long before they cover the graph.",
    space: "Each side stores distances and parents for the vertices it discovered.",
    correctness: [
      [
        "Finish the level",
        "The first contact is not always the best one within a level. Completing the level and taking the smallest total guarantees a shortest path, because all paths that remain are at least as long as the sum of both depths plus one.",
      ],
    ],
    mistakes: [
      "Stopping at the first contact without comparing the other contacts of the same level",
      "Searching forwards from the destination in a directed graph",
    ],
    edgeCases: [
      "Source and destination are the same vertex: the answer is 0",
      "If one frontier becomes empty, no path exists",
    ],
    applications: [
      "Shortest connection between two people in a social network",
      "Solving puzzles such as the 15-puzzle when the goal state is known",
      "Word ladders",
    ],
  },
  "zero-one-bfs": {
    problem: "Find shortest paths from one source when every edge weight is 0 or 1.",
    intuition:
      "Following a weight-0 edge does not increase the distance, so its endpoint is as urgent as the current vertex and goes to the front. A weight-1 edge leads one step farther, so its endpoint goes to the back.",
    input: "A graph whose weights are all 0 or 1, and a start vertex. Any other weight is refused.",
    strategy:
      "Run Dijkstra's algorithm with a double-ended queue in place of the priority queue. The deque stays sorted by itself, so no logarithmic factor is needed.",
    example: [
      "Start at A with distance 0. Edges to B and D cost 1, the edge to C costs 0.",
      "C goes to the front, B and D to the back.",
      "C is processed next at distance 0. Its free edge to G puts G at the front, also at distance 0.",
      "G reaches H at cost 1, so the path A → C → G → H costs 1.",
    ],
    time: "Every edge can add one entry to the deque, and each deque operation takes constant time.",
    space:
      "The deque can hold several entries for one vertex, at most one per improvement and so at most O(E) in total.",
    correctness: [
      [
        "Deque invariant",
        "The entries in the deque are ordered and span at most two values, d and d + 1. Front insertions add d and back insertions add d + 1, which keeps both properties. The front is therefore always a closest vertex, as in Dijkstra's algorithm.",
      ],
    ],
    mistakes: [
      "Marking a vertex as final when it is discovered; a later weight-0 edge can still improve it",
      "Putting weight-0 neighbors at the back",
    ],
    edgeCases: [
      "If all weights are 1, this is ordinary BFS",
      "If all weights are 0, every reachable vertex has distance 0",
    ],
    applications: [
      "Grids where some moves are free",
      "Fewest walls to break through in a maze",
      "Fewest edges to reverse to make a target reachable",
    ],
  },
  dijkstra: {
    problem:
      "Find the shortest distance from one source to every other vertex when no edge weight is negative.",
    intuition:
      "Among all vertices that are not final, the one with the smallest tentative distance cannot be improved: any other route to it would first pass through a vertex that is already at least as far away.",
    input:
      "A graph with nonnegative weights and a start vertex. A negative edge is refused with a suggestion to use Bellman-Ford.",
    strategy:
      "Keep tentative distances in a priority queue. Repeatedly extract the closest vertex, make it final, and relax its outgoing edges. An improved vertex is added again, and its older entries are skipped when they come out.",
    example: [
      "Start at A. Relaxing its edges gives B = 7 and C = 2.",
      "C is closest. Going through it improves B to 5 and sets D = 10 and E = 8.",
      "B is next at 5 and improves D to 7. The entry D: 10 is now stale.",
      "D becomes final at 7 and E at 8. F ends at 10 through A → C → E → F.",
    ],
    time: "Each relaxation adds at most one heap entry, so there are at most E insertions and removals at O(log E) = O(log V) each. A plain array in place of the heap gives O(V²), which is better for dense graphs.",
    space:
      "Distances and predecessors take O(V). The heap can hold one entry per edge, because outdated entries stay until they are extracted.",
    correctness: [
      ["Invariant", "When a vertex is extracted, its tentative distance is its true distance."],
      [
        "Why it holds",
        "Take the first vertex u for which it would fail. A shorter path to u must leave the set of final vertices along some edge to y. Weights are nonnegative, so y is no farther than u, and y already has its true distance. Then y would have been extracted before u.",
      ],
    ],
    mistakes: [
      "Using it with negative edges, which can make a final vertex wrong",
      "Forgetting to skip stale heap entries",
      "Adding a large constant to all weights to remove negative ones, which changes which path is shortest",
    ],
    edgeCases: [
      "Unreachable vertices keep distance ∞",
      "Zero-weight edges are fine",
      "Several shortest paths may exist; ties decide which one is reported",
    ],
    applications: [
      "Route planning",
      "Network routing protocols such as OSPF",
      "A building block of A* and of minimum-cost flow",
    ],
  },
  "bellman-ford": {
    problem:
      "Find shortest distances from one source when edges may have negative weights, or report a negative cycle.",
    intuition:
      "A shortest path without cycles has at most V − 1 edges. If every edge is relaxed V − 1 times, the improvements have had time to travel along any such path.",
    input:
      "A weighted graph and a start vertex. An undirected negative edge can be walked back and forth, so it counts as a negative cycle.",
    strategy:
      "In each round, relax every edge once. Stop early when a round changes nothing. If something still improves in round V, some reachable cycle has a negative total.",
    example: [
      "Start at A with distance 0. Round 1 finds B = 6 and C = 4 and then improves B to 1 through the edge C → B of weight −3.",
      "The improvement carries on to D, E and F.",
      "A later round changes nothing, so the distances are final. F costs 5 through A → C → B → D → E → F.",
    ],
    time: "There are at most V − 1 rounds of E relaxations, plus one round for the check. With early termination, graphs with short shortest paths finish after a few rounds.",
    space: "Only distances and predecessors are stored.",
    correctness: [
      [
        "Loop invariant",
        "After round i, every distance is at most the length of the shortest path that uses at most i edges.",
      ],
      [
        "Negative cycles",
        "If no edge can be relaxed, adding up the inequalities dist[v] ≤ dist[u] + w around any reachable cycle shows that its weight is at least 0. So a relaxation in round V proves that a negative cycle exists.",
      ],
    ],
    mistakes: [
      "Relaxing edges out of vertices that are still at ∞",
      "Reporting a negative cycle that the source cannot reach as if it affected the result",
      "Reading distances as valid after a negative cycle was found",
    ],
    edgeCases: [
      "A negative cycle that the source cannot reach does not matter",
      "A single vertex needs no rounds",
    ],
    applications: [
      "Detecting arbitrage between currencies",
      "Distance-vector routing protocols such as RIP",
      "Preparing weights for Johnson's all-pairs algorithm",
    ],
  },
  "floyd-warshall": {
    problem: "Find the shortest distance between every pair of vertices.",
    intuition:
      "Allow intermediate vertices one at a time. When vertex k becomes available, the best route from i to j either ignores it or goes from i to k and then from k to j, and both parts are known already.",
    input:
      "A weighted graph. Negative weights are allowed; negative cycles are detected and reported.",
    strategy:
      "Start with a matrix of direct edges, 0 on the diagonal and ∞ elsewhere. For each k, test for every pair whether going through k is shorter. A second matrix stores the next vertex on each path.",
    example: [
      "In the example, A reaches C directly at cost 8.",
      "With B available, A → B → C costs 3 + (−2) = 1, so D[A][C] becomes 1.",
      "With C available, A reaches D at 1 + 2 = 3.",
      "After all four vertices, the matrix holds every shortest distance.",
    ],
    time: "Three nested loops over the vertices give exactly V³ comparisons, whatever the number of edges.",
    space:
      "One V × V matrix is enough, because the row and column of k do not change during round k. A second matrix is needed to rebuild paths.",
    correctness: [
      [
        "Optimal substructure",
        "After round k, D[i][j] is the length of a shortest path whose intermediate vertices are all among the first k. A shortest path through k consists of two shortest paths that do not use k inside.",
      ],
      [
        "Negative cycles",
        "A diagonal entry below 0 means that a vertex can return to itself at negative cost.",
      ],
    ],
    mistakes: [
      "Putting the loop over k inside, which gives wrong results",
      "Adding to an ∞ that is stored as the largest integer, which overflows",
    ],
    edgeCases: [
      "Pairs without a path stay at ∞",
      "With a negative cycle, the entries of pairs that can use it are meaningless",
    ],
    applications: [
      "Small dense graphs where all distances are needed",
      "Transitive closure",
      "Finding the most central vertex of a network",
    ],
  },
  "a-star": {
    problem: "Find a shortest path from a start to one goal while exploring as little as possible.",
    intuition:
      "Dijkstra's algorithm spreads evenly in all directions. A* adds an estimate of the distance that remains, so cells that lead towards the goal are tried first.",
    input:
      "A grid with walls, a start and a goal. Moves go in four directions and cost 1. Choose the Manhattan, Euclidean or zero heuristic.",
    strategy:
      "Order the open set by f(n) = g(n) + h(n), where g is the cost so far and h the estimate. Close the cell with the smallest f, update its neighbors, and stop when the goal itself is selected.",
    example: [
      "The start gets g = 0 and f equal to its estimate, 10 in the example.",
      "Cells to the right keep f = 10 until the wall blocks them.",
      "The search then spreads along the wall, because detours raise f.",
      "When the goal is selected, following the predecessors back gives a path of 18 moves.",
    ],
    time: "With a heap, at most E updates cost O(log V) each. A good heuristic closes far fewer cells in practice, but the worst case is the same as for Dijkstra's algorithm.",
    space:
      "Costs, predecessors and the open set can cover every cell. On a grid each cell has at most four neighbors, so the heap stays O(V).",
    correctness: [
      [
        "Admissible heuristic",
        "If h never overestimates, some cell on an optimal path is always in the open set with f at most the optimal cost. The goal cannot be selected with a larger cost before that cell.",
      ],
      [
        "Consistent heuristic",
        "If h drops by at most the cost of each move, f never decreases along a path and a closed cell never has to be reopened. All three heuristics here are consistent.",
      ],
    ],
    mistakes: [
      "Stopping when the goal is first added to the open set instead of when it is selected",
      "Using Manhattan distance when diagonal moves are allowed, which overestimates",
    ],
    edgeCases: [
      "If walls separate start and goal, the open set runs empty",
      "With h = 0, A* is Dijkstra's algorithm",
    ],
    applications: [
      "Pathfinding in games and robotics",
      "Route planning on road maps",
      "Solving sliding puzzles",
    ],
  },
  prim: {
    problem:
      "Connect all vertices of a weighted undirected graph with edges of the smallest total weight.",
    intuition:
      "Grow one tree from a start vertex. The cheapest edge that leaves the tree is always safe to add.",
    input:
      "An undirected weighted graph. Directed graphs are refused, with an offer to convert them. In a disconnected graph, one tree is built per component.",
    strategy:
      "Keep the edges that leave the tree in a priority queue. Extract the lightest one, skip it if both ends are already inside, and otherwise add its new vertex and that vertex's edges.",
    example: [
      "Start at A. Its edges cost 4 (to B) and 3 (to C), so AC is chosen.",
      "The lightest edge leaving {A, C} is AB at 4, then BD at 2 and DE at 3.",
      "EG at 5 follows, and then GF at 1.",
      "All seven vertices are connected at total weight 18.",
    ],
    time: "Each edge is inserted and removed at most twice, at O(log E) = O(log V) each.",
    space: "The priority queue can hold O(E) edges.",
    correctness: [
      [
        "Cut property",
        "Split the vertices into two sets. A lightest edge across the split belongs to some minimum spanning tree. Prim's algorithm always applies this to the tree and the rest.",
      ],
      [
        "Exchange argument",
        "If a minimum tree does not contain the chosen edge, adding it closes a cycle that crosses the cut a second time. Swapping that other edge for the chosen one does not increase the weight.",
      ],
    ],
    mistakes: [
      "Adding distances from the start as in Dijkstra's algorithm; Prim compares single edge weights",
      "Running it on a directed graph",
    ],
    edgeCases: [
      "A disconnected graph has only a spanning forest",
      "With equal weights, several minimum trees may exist",
      "Negative weights cause no problem",
    ],
    applications: [
      "Planning cable, water or road networks",
      "Approximating traveling salesperson tours",
      "Generating mazes",
    ],
  },
  kruskal: {
    problem:
      "Connect all vertices of a weighted undirected graph with edges of the smallest total weight.",
    intuition:
      "Consider edges from lightest to heaviest and keep each one that joins two separate pieces. An edge inside one piece would only close a cycle.",
    input:
      "An undirected weighted graph. If it is disconnected, the result is a minimum spanning forest.",
    strategy:
      "Sort the edges. For each edge, ask Union-Find whether its ends are already connected. If not, keep the edge and merge the two sets.",
    example: [
      "The lightest edge is FG at 1, followed by BD at 2. Both join separate vertices.",
      "AC and DE at 3 are kept, then AB at 4.",
      "BC at 5 is rejected: B and C are already connected through A.",
      "EG at 5 joins the last two pieces. The total is 18, the same as with Prim's algorithm.",
    ],
    time: "Sorting costs O(E log E). The E finds and V − 1 unions take almost constant amortized time each, so sorting dominates.",
    space: "Union-Find takes O(V) and the sorted edge list O(E).",
    correctness: [
      [
        "Cycle property",
        "A rejected edge is a heaviest edge on the cycle it closes, because all others on that cycle were considered earlier. Some minimum spanning tree does without it.",
      ],
      [
        "Cut property",
        "An accepted edge is a lightest edge leaving the component of one of its ends, so it is safe.",
      ],
    ],
    mistakes: [
      "Testing only whether both ends were seen before; they may still be in different components",
      "Forgetting to sort by weight",
    ],
    edgeCases: [
      "Equal weights can be taken in any order",
      "Processing can stop after V − 1 accepted edges",
    ],
    applications: [
      "Single-linkage clustering, by stopping when k components are left",
      "Network design",
      "Image segmentation",
    ],
  },
  "connected-components": {
    problem:
      "Split an undirected graph into groups so that two vertices are in the same group exactly when a path joins them.",
    intuition:
      "Start anywhere and mark everything you can reach. That is one component. Repeat from any vertex that is still unmarked.",
    input:
      "An undirected graph. For directed graphs the matching question is about strongly connected components.",
    strategy:
      "Go through the vertices in order. At each unvisited vertex, start a new component and run BFS from it.",
    example: [
      "Start at A: BFS reaches B and C. That is component 1.",
      "D is unvisited, so it starts component 2, which also contains E and F.",
      "G starts component 3 with H.",
      "I has no edges and forms component 4 alone.",
    ],
    time: "All searches together visit every vertex once and scan every edge twice.",
    space: "The component numbers and the queue take one entry per vertex.",
    correctness: [
      [
        "Every group is complete",
        "BFS from s reaches exactly the vertices connected to s. Being connected is reflexive, symmetric and transitive, so the groups never overlap.",
      ],
    ],
    mistakes: [
      "Running one search and assuming that it covers the graph",
      "Using it on a directed graph, where reachability is not symmetric",
    ],
    edgeCases: ["An isolated vertex is a component", "An empty graph has no components"],
    applications: [
      "Finding separate groups in social networks",
      "Labeling regions in images",
      "Checking whether a network is connected",
    ],
  },
  "bipartite-check": {
    problem:
      "Decide whether the vertices can be colored with two colors so that every edge joins different colors.",
    intuition:
      "Once one vertex has a color, its neighbors must have the other one, and so on. The coloring is forced, so it either succeeds or runs into a contradiction.",
    input: "An undirected graph. It may be disconnected.",
    strategy:
      "Run BFS from an uncolored vertex and give each new vertex the opposite color of its parent. If an edge joins two vertices of the same color, the graph is not bipartite.",
    example: [
      "Color A with color 1. Its neighbors B and D get color 2.",
      "Their neighbors C, E and G get color 1, and F gets color 2.",
      "Every edge joins different colors, so the graph is bipartite.",
      "Adding an edge between A and C would join two vertices of color 1 and close an odd cycle.",
    ],
    time: "This is one BFS over all components, with a constant amount of extra work per edge.",
    space: "One color per vertex plus the queue.",
    correctness: [
      [
        "Odd cycles",
        "Along a cycle, colors must alternate, which is impossible for an odd length. Conversely, a conflict between u and v closes an odd cycle through their common BFS ancestor. So a graph is bipartite exactly when it has no odd cycle.",
      ],
    ],
    mistakes: [
      "Checking only one component",
      "Concluding that any cycle rules out two colors; even cycles are fine",
    ],
    edgeCases: ["A graph without edges is bipartite", "Every tree is bipartite"],
    applications: [
      "Assigning workers to jobs, which needs a bipartite graph",
      "Scheduling with two time slots",
      "Checking whether conflicts split people into two camps",
    ],
  },
  "cycle-detection": {
    problem: "Decide whether a graph contains a cycle, and show one if it does.",
    intuition:
      "During a depth-first search, an edge that leads back to a vertex on the current path closes a loop.",
    input:
      "A directed or undirected graph. The rule differs: in a directed graph only vertices on the active path count, and in an undirected graph any visited vertex except the parent does.",
    strategy:
      "Give each vertex one of three states: waiting, active or finished. An edge from the current vertex to an active one is a back edge, and the path between them is the cycle.",
    example: [
      "In the example, the search follows A → B → C → D → E.",
      "From E there is an edge to B, which is still active.",
      "The path from B to E together with this edge is the cycle B → C → D → E → B.",
    ],
    time: "Every vertex and edge is examined at most once per direction, and the search stops at the first cycle.",
    space: "The states and the recursion stack take one entry per vertex.",
    correctness: [
      [
        "Back edges",
        "If a cycle exists, consider its first discovered vertex v. All other vertices of the cycle are reached before v finishes, so the edge that leads back to v finds v active. Without a cycle, no edge can lead to an active vertex.",
      ],
    ],
    mistakes: [
      "Treating every visited vertex as a cycle in a directed graph; finished vertices are harmless",
      "Reporting the edge to the parent as a cycle in an undirected graph",
    ],
    edgeCases: [
      "Disconnected graphs need a search from every unvisited vertex",
      "Two opposite directed edges form a cycle of length 2",
    ],
    applications: [
      "Finding deadlocks in resource graphs",
      "Rejecting circular dependencies between packages",
      "Validating a DAG before topological sorting",
    ],
  },
  "topological-sort": {
    problem:
      "Order the vertices of a directed graph so that every edge points from an earlier to a later vertex.",
    intuition:
      "A task without open prerequisites can be done now. Doing it may free other tasks. If at some point every remaining task waits for another one, they wait in a circle.",
    input:
      "A directed graph. If it contains a cycle, no complete order exists, and the visualization shows the vertices that are stuck.",
    strategy:
      "This is Kahn's algorithm. Count incoming edges, put all vertices with count 0 in a queue, and repeatedly remove one. Lower the counts of its successors and add those that reach 0.",
    example: [
      "A and B have no incoming edges, so both start in the queue.",
      "Removing A lowers the count of C and D. Removing B frees D.",
      "C and D free E, F and G, which in turn free H.",
      "The order is A, B, C, D, E, F, G, H.",
    ],
    time: "Counting takes O(V + E). Each vertex is removed once and each edge lowers a count once.",
    space: "The counts and the queue take one entry per vertex.",
    correctness: [
      [
        "Edges point forward",
        "A vertex enters the queue only after all its predecessors were removed, so it comes after them.",
      ],
      [
        "Cycles are detected",
        "Every acyclic graph has a vertex without incoming edges: otherwise, walking backwards would never end. So if the queue runs empty early, the remaining vertices contain a cycle.",
      ],
    ],
    mistakes: [
      "Forgetting to compare the length of the order with the number of vertices",
      "Assuming that the order is unique",
    ],
    edgeCases: [
      "Several valid orders usually exist; this version prefers alphabetical order at the start",
      "A graph without edges can be ordered in any way",
    ],
    applications: [
      "Build systems and package managers",
      "Course prerequisites",
      "Evaluating spreadsheet formulas",
    ],
  },
  kosaraju: {
    problem:
      "Group the vertices of a directed graph so that within each group every vertex can reach every other.",
    intuition:
      "Contracting each group gives a DAG. A search that starts in a sink of that DAG cannot leave its group. Reversing all edges turns sources into sinks, and finishing times reveal the sources.",
    input: "A directed graph. In undirected graphs, connected components answer the question.",
    strategy:
      "First run DFS on the graph and record the order in which vertices finish. Then reverse all edges and run DFS again, starting from the last finished vertex. Every tree of the second pass is one component.",
    example: [
      "The first pass finishes A last.",
      "In the reversed graph, the search from A reaches C and B and nothing else. That is the first component.",
      "The next unvisited vertex in reverse finishing order yields {D, E, F}, and the last search yields {G, H}.",
    ],
    time: "Two searches and one reversal each take O(V + E).",
    space:
      "The reversed graph needs a copy of all edges. The order, marks and recursion stack need O(V).",
    correctness: [
      [
        "Finishing order",
        "If an edge leads from component X to component Y, some vertex of X finishes after every vertex of Y. So the last finished vertex lies in a source component.",
      ],
      [
        "Reversal",
        "Reversing edges keeps the components, but a source becomes a sink. The second search therefore stays inside one component.",
      ],
    ],
    mistakes: [
      "Using discovery order in place of finishing order",
      "Forgetting to clear the visited marks between passes",
    ],
    edgeCases: [
      "In a DAG every vertex is its own component",
      "A vertex without edges is a component",
    ],
    applications: [
      "Solving 2-SAT",
      "Analyzing links between web pages",
      "Finding groups of modules that depend on each other",
    ],
  },
  tarjan: {
    problem:
      "Group the vertices of a directed graph so that within each group every vertex can reach every other, in a single search.",
    intuition:
      "During DFS, track the earliest vertex on the stack that each vertex can get back to. A vertex that can only get back to itself is the entrance of a component, and everything above it on the stack belongs to it.",
    input: "A directed graph.",
    strategy:
      "Give each vertex an index when it is discovered and a low-link, the smallest index it can reach through its subtree and one more edge to a vertex on the stack. When low equals index, pop the component.",
    example: [
      "The search runs A → B → C. The edge C → A sets low[C] to the index of A.",
      "C continues to G and G to H. The edge H → G closes the first component, {G, H}, which is popped.",
      "B also leads to D, E and F. Back at D, low equals index, so {D, E, F} is popped.",
      "A is the entrance of {A, B, C}.",
    ],
    time: "One DFS. Every vertex is pushed and popped once.",
    space:
      "Indices, low-links, the component stack and the recursion stack take one entry per vertex. No reversed graph is needed.",
    correctness: [
      [
        "Stack invariant",
        "A vertex stays on the stack exactly as long as it can reach an earlier vertex that is still on the stack.",
      ],
      [
        "Roots",
        "low[u] = index[u] means that nothing in the subtree of u reaches above u, so u and the vertices above it on the stack form a complete component.",
      ],
    ],
    mistakes: [
      "Updating low through edges to vertices that already left the stack",
      "Popping a component before all neighbors were examined",
    ],
    edgeCases: [
      "Components appear in reverse topological order",
      "In a DAG every vertex is its own component",
    ],
    applications: [
      "Compilers, to find mutually recursive functions",
      "Solving 2-SAT",
      "The same low-link idea finds bridges and articulation points",
    ],
  },
} as const satisfies Record<string, AlgorithmContent>;
