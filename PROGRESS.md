# Progress

## Milestones

- [x] Phases 1 to 5: playground, catalog, comparison, benchmarks, counterexamples, practice
- [x] Audit of everything that existed ([docs/implementation-audit.md](docs/implementation-audit.md))
- [x] 21 further algorithms and data structures, and reference code in four languages
- [x] Sharing, embeds, saved workspaces, notes, settings, exports
- [x] Learning paths, complexity reference, presentation mode, exercises, classroom
- [x] Landing page, navigation, command palette, tour
- [x] Responsive layout, accessibility checks, installation and offline pages
- [x] Performance, security headers, error pages, search engine data
- [x] Optional parts behind configuration: synchronization, live classroom, AI tutor, statistics
- [x] Documentation, CI with browser tests, instructions for Vercel
- [ ] Deployment to Vercel (needs the owner's account)
- [ ] Trying the optional parts against the real services (needs accounts and keys)

## Verification

Last run on 2027-01-02, on Windows 11 with Node.js 24 and Chrome.

| Check                        | Result                                                               |
| ---------------------------- | -------------------------------------------------------------------- |
| Formatting, types, ESLint    | No errors                                                            |
| Unit and component tests     | 1119 passed in 25 files                                              |
| Reference code               | 80 Python programs, 95,319 Java checks and 208,374 C++ checks passed |
| Production build             | Succeeded, 211 static pages                                          |
| Browser tests, including axe | 166 passed                                                           |
| `npm audit`                  | 0 known vulnerabilities                                              |
| Lighthouse                   | See [docs/performance.md](docs/performance.md)                       |

## Contents

| Part               | Contents                                                      |
| ------------------ | ------------------------------------------------------------- |
| Catalog            | 66 algorithms, 14 data structures, 9 categories               |
| Compare            | 15 problems, 30 suggested comparisons                         |
| Benchmark          | 13 problems, 46 implementations                               |
| Counterexamples    | 9 problems, 16 flawed strategies                              |
| Practice           | Predictions for 20 algorithms, 11 manual exercises            |
| Challenges         | 46: 16 beginner, 19 intermediate, 11 advanced                 |
| Learning paths     | 10 paths with 159 tasks                                       |
| Exercises to build | 9 kinds                                                       |
| Correctness        | 10 algorithms with an invariant that is checked on every step |

## Known limitations

- Inputs are small so that drawings stay readable: 16 vertices (8 for Floyd-Warshall), 24 array values
  (32 for searching), 80 operations per structure.
- A\* works on a grid with four directions and unit costs, not on drawn graphs.
- Tries accept only lowercase a to z. The hash function is a simple character sum that can be followed by
  hand.
- Browser tests run in Chrome only. Firefox, Safari and physical touch devices have not been tested.
- There was no test with a screen reader. Automatic checks find only a part of all problems.
- Synchronization, rooms across devices and the AI tutor have not been run against the real services.
- Benchmark times describe one browser on one device.
- A minimized counterexample is only locally minimal.
- Data stays in one browser unless it is exported or synchronized.
- Only pages that were opened before are available offline.
- The solution of an exercise is part of its link, so exercises are for practice and not for exams.

## Checklist

What a tick stands for:

- **Implementation, unit tests:** results are compared with an independent solution, such as brute
  force, or with a defining property, in `tests/`.
- **Visualization, playback:** a browser test opens the page, runs it to the end and steps back, with
  no console error. A unit test compares every step played backward with the same step played forward.
- **Pseudocode:** every step highlights an existing line.
- **Educational content:** all sections are present, and the code in four languages passes its own tests.
- **Input validation:** the smallest and largest input run or are refused with a reason, and input
  beyond a limit is refused.

### Graph Algorithms (20)

| Algorithm                  | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| -------------------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Breadth-First Search       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Depth-First Search         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Bidirectional BFS          |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| 0-1 BFS                    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Dijkstra's Algorithm       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Bellman-Ford               |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Floyd-Warshall             |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| A\* Pathfinding            |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Prim's Algorithm           |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Kruskal's Algorithm        |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Connected Components       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Bipartite Checking         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Cycle Detection            |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Topological Sort           |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Kosaraju's Algorithm       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Tarjan's Algorithm         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Borůvka's Algorithm        |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Shortest Paths in a DAG    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Edmonds–Karp Maximum Flow  |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Maximum Bipartite Matching |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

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

### Dynamic Programming (17)

| Algorithm                       | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ------------------------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Fibonacci Numbers               |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Climbing Stairs                 |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| House Robber                    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| 0/1 Knapsack                    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Longest Common Subsequence      |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Longest Increasing Subsequence  |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Edit Distance                   |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Coin Change                     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Subset Sum                      |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Unique Paths                    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Minimum Path Sum                |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Weighted Interval Scheduling    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Unbounded Knapsack              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Rod Cutting                     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Partition Equal Subset Sum      |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Matrix Chain Multiplication     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Longest Palindromic Subsequence |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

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

### Strings (3)

| Algorithm             | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| --------------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Naive String Matching |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Knuth–Morris–Pratt    |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Z Algorithm           |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Backtracking (4)

| Algorithm              | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ---------------------- | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Subset Generation      |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Permutation Generation |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| N-Queens               |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Sudoku Solver          |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |

### Data Structures (14)

| Algorithm          | Implementation | Visualization | Pseudocode | Educational content | Unit tests | Input validation | Playback | Verified |
| ------------------ | :------------: | :-----------: | :--------: | :-----------------: | :--------: | :--------------: | :------: | :------: |
| Stack              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Queue              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Singly Linked List |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Doubly Linked List |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Deque              |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Binary Search Tree |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| AVL Tree           |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Red-Black Tree     |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Segment Tree       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Fenwick Tree       |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Binary Heap        |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Trie               |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Hash Table         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
| Union-Find         |       ✓        |       ✓       |     ✓      |          ✓          |     ✓      |        ✓         |    ✓     |    ✓     |
