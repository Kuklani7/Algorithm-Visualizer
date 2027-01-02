# Progress

## Phases

- [x] Phase 1: BFS and DFS playground
- [x] Phase 2: weighted graphs, shortest paths, spanning trees, components, Union-Find
- [x] Phase 3: sorting, searching, dynamic programming, greedy, divide and conquer, data structures
- [x] Phase 4: comparison, benchmarks in a Web Worker, saved experiments
- [x] Phase 5: counterexamples, practice, challenges, recommendation, correctness, dashboard
- [ ] Deploy to Vercel
- [ ] Later ideas (see `ROADMAP.md`)

## Verification

Last run on 2027-01-01, on Windows 11 with Node.js 24 and Chrome.

| Check                                                       | Result                           |
| ----------------------------------------------------------- | -------------------------------- |
| `npm test`                                                  | 746 tests passed                 |
| `npm run typecheck`, `npm run lint`, `npm run format:check` | No errors or warnings            |
| `npm run build`                                             | Succeeded                        |
| `npm run test:e2e`                                          | 112 browser tests passed         |
| `npm run test:reference`                                    | 59 Python implementations passed |

The Java reference code is checked by CI. It has not changed in phases 4 and 5.

## Phases 4 and 5

| Part            | Contents                                                                        |
| --------------- | ------------------------------------------------------------------------------- |
| Compare         | 14 problems, 27 suggested comparisons, three kinds of synchronization           |
| Benchmark       | 12 problems, 43 implementations, cancelling, time limits, history, CSV and JSON |
| Counterexamples | 9 problems, 16 flawed strategies, three search methods, minimizing              |
| Practice        | Predictions for 20 algorithms, 11 manual exercises                              |
| Challenges      | 40: 15 beginner, 16 intermediate, 9 advanced                                    |
| Correctness     | 10 algorithms with an invariant that is checked on every step                   |
| Recommendation  | 4 guides, every combination of answers tested                                   |
| Dashboard       | Derived from an event log in IndexedDB, with export, import and reset           |

## Known limitations

- Inputs are small so that drawings stay readable: 16 vertices (8 for Floyd-Warshall), 24 array values
  (32 for searching), 14 characters for string problems, 12 intervals, 80 operations per structure.
- Custom input survives moving between pages but not a reload. Use JSON export to keep a graph.
- A\* works on a grid with four directions and unit costs, not on drawn graphs.
- Tries accept only lowercase a to z. The hash function is a simple character sum, chosen because it
  can be followed by hand.
- Browser tests run in Chrome only. Firefox, Safari and physical touch devices have not been tested.
- Accessibility has not been audited with a screen reader.
- The browser tests are not part of CI.
- Benchmark times describe one browser on one device. Browsers round the clock, so very short runs are
  marked as unreliable.
- A minimized counterexample is only locally minimal.
- Progress and experiments stay in one browser. Export them to move them.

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
