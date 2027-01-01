# Progress

## Phases

- [x] Phase 1: BFS and DFS playground
- [x] Phase 2: weighted graphs, shortest paths, spanning trees, components, Union-Find
- [x] Phase 3: sorting, searching, dynamic programming, greedy, divide and conquer, data structures
- [ ] Deploy to Vercel
- [ ] Phase 4 and later (see `ROADMAP.md`)

## Verification

Last run on 2026-12-31, on Windows 11 with Node.js 24 and Chrome.

| Check                                                       | Result                                           |
| ----------------------------------------------------------- | ------------------------------------------------ |
| `npm test`                                                  | 371 tests passed                                 |
| `npm run typecheck`, `npm run lint`, `npm run format:check` | No errors or warnings                            |
| `npm run build`                                             | Succeeded                                        |
| `npm run test:e2e`                                          | 91 browser tests passed                          |
| `npm run test:reference`                                    | 59 Python implementations passed                 |
| `ReferenceCodeTest` (JDK 21)                                | All 59 Java implementations, 14008 checks passed |

## Known limitations

- Inputs are small so that drawings stay readable: 16 vertices (8 for Floyd-Warshall), 24 array values
  (32 for searching), 14 characters for string problems, 12 intervals, 80 operations per structure.
- Custom input survives moving between pages but not a reload. Use JSON export to keep a graph.
- A\* works on a grid with four directions and unit costs, not on drawn graphs.
- Tries accept only lowercase a to z. The hash function is a simple character sum, chosen because it
  can be followed by hand.
- Browser tests run in Chrome only. Firefox, Safari and physical touch devices have not been tested.
- Accessibility has not been audited with a screen reader.
- The CI workflow has not run yet, because it has not been pushed.

## Checklist

What a tick stands for:

- **Implementation, unit tests:** results are compared with an independent solution, such as brute
  force, or with a defining property, in `tests/`.
- **Visualization, playback:** a browser test opens the page, runs it to the end and steps back, with
  no console error. A unit test compares every step played backward with the same step played forward.
- **Pseudocode:** every step highlights an existing line.
- **Educational content:** all sections are present, and the Java and Python code passes its own tests.
- **Input validation:** the smallest and largest input run or are refused with a reason, and input
  beyond a limit is refused.

### Graph Algorithms (16)

| Algorithm            | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| -------------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Breadth-First Search |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Depth-First Search   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Bidirectional BFS    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| 0-1 BFS              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Dijkstra's Algorithm |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Bellman-Ford         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Floyd-Warshall       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| A* Pathfinding       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Prim's Algorithm     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Kruskal's Algorithm  |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Connected Components |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Bipartite Checking   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Cycle Detection      |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Topological Sort     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Kosaraju's Algorithm |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Tarjan's Algorithm   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Sorting (8)

| Algorithm      | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| -------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Bubble Sort    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Selection Sort |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Insertion Sort |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Merge Sort     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Quick Sort     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Heap Sort      |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Counting Sort  |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Radix Sort     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Searching (5)

| Algorithm     | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Linear Search |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Binary Search |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Lower Bound   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Upper Bound   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Jump Search   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Dynamic Programming (12)

| Algorithm                      | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ------------------------------ | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Fibonacci Numbers              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Climbing Stairs                |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| House Robber                   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| 0/1 Knapsack                   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Longest Common Subsequence     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Longest Increasing Subsequence |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Edit Distance                  |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Coin Change                    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Subset Sum                     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Unique Paths                   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Minimum Path Sum               |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Weighted Interval Scheduling   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Greedy Algorithms (6)

| Algorithm                   | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| --------------------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Interval Scheduling         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Interval Partitioning       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Fractional Knapsack         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Huffman Coding              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Minimizing Maximum Lateness |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Offline Caching             |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Divide and Conquer (3)

| Algorithm        | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ---------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Quick Select     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Count Inversions |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Maximum Subarray |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Data Structures (9)

| Algorithm          | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ------------------ | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Stack              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Queue              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Singly Linked List |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Binary Search Tree |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| AVL Tree           |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Binary Heap        |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Trie               |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Hash Table         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Union-Find         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
