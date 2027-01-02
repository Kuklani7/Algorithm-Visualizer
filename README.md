# AlgoScope

**Build. Visualize. Compare. Understand.**

AlgoScope runs algorithms and data structures on input you build, and shows every operation: what is
stored, which line of pseudocode is executing, and why it comes next. You can step forward and
backward, scrub the timeline, or let it play.

![Dijkstra's algorithm in the playground, paused at a step with the distance table and pseudocode](docs/images/playground.jpg)

Developed by Rachit Kuklani, Computer Science student and Algorithms Teaching Assistant at the
University at Buffalo. This is a personal project, not a product of the university.

## Features

**See it run**

- **Own input:** draw weighted graphs, type arrays and strings, build walls on a grid, edit item and interval
  tables, or operate a data structure call by call. Seeded random input, undo and redo.
- **Playback** in both directions, at five speeds, with variables, queues, tables and recursion trees.
- **Clear refusals:** if an algorithm cannot run on your input, AlgoScope says why and offers a fix or a
  suitable algorithm. It never changes the input by itself.
- **Explanations:** an article for every entry with intuition, complexity, a correctness argument and tested
  reference code in Java, Python, C++ and TypeScript. The code is for reading and does not run in the browser.

**Examine it**

- **Compare** two to four algorithms on the same input: 30 suggested comparisons in 15 problems.
- **Benchmark** 46 implementations in 13 problems. Running times are measured in a Web Worker, next to
  operation counts, statistics and the fit to the theory.
- **Counterexamples** to 16 plausible but flawed strategies: search, minimize, and see the decision that
  cannot be repaired.
- **Complexity reference** with a searchable table and growth curves.

| Comparison                                                            | Benchmark                                                           | Counterexample                                                                   |
| --------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ![Merge sort and quick sort side by side](docs/images/comparison.jpg) | ![Measured running times of three sorts](docs/images/benchmark.jpg) | ![A coin system that breaks the greedy strategy](docs/images/counterexample.jpg) |

**Learn and teach**

- **Ten learning paths.** Progress comes from what you have done, not from ticking boxes.
- **Practice:** predict the next step of 20 algorithms, run 11 by hand, or solve 46 challenges with hints.
- **Correctness:** ten invariants, checked on every step of a real run.
- **Instructor tools:** build nine kinds of exercises and share them as a link. Every valid answer is accepted.
- **Classroom:** lead an execution, ask what happens next, and show how the class answered. Without a server it
  connects tabs of one browser.
- **Presentation mode** with annotations, pause points, high contrast and a QR code.

**Keep and share**

- **Links** that contain the input and the step, without a server. Embeds for other websites.
- **Workspaces and notes** in the browser, with automatic saving, recovery, search, tags, export and import.
- **Exports** as PNG, SVG, JSON, CSV and a printable report.
- Opened pages also work without a connection, and the site can be installed.

Accounts with synchronization, live classrooms across devices, page statistics and an AI tutor are optional
and off until they are [configured](.env.example).

## Algorithms

66 algorithms and 14 data structures. Some belong to two categories; this list counts them once.

- **Graph Algorithms (20):** Breadth-First Search, Depth-First Search, Bidirectional BFS, 0-1 BFS, Dijkstra's Algorithm, Bellman-Ford, Floyd-Warshall, A\* Pathfinding, Prim's Algorithm, Kruskal's Algorithm, Connected Components, Bipartite Checking, Cycle Detection, Topological Sort, Kosaraju's Algorithm, Tarjan's Algorithm, Borůvka's Algorithm, Shortest Paths in a DAG, Edmonds–Karp Maximum Flow, Maximum Bipartite Matching
- **Sorting (8):** Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort, Counting Sort, Radix Sort
- **Searching (5):** Linear Search, Binary Search, Lower Bound, Upper Bound, Jump Search
- **Dynamic Programming (17):** Fibonacci Numbers, Climbing Stairs, House Robber, 0/1 Knapsack, Longest Common Subsequence, Longest Increasing Subsequence, Edit Distance, Coin Change, Subset Sum, Unique Paths, Minimum Path Sum, Weighted Interval Scheduling, Unbounded Knapsack, Rod Cutting, Partition Equal Subset Sum, Matrix Chain Multiplication, Longest Palindromic Subsequence
- **Greedy Algorithms (6):** Interval Scheduling, Interval Partitioning, Fractional Knapsack, Huffman Coding, Minimizing Maximum Lateness, Offline Caching
- **Divide and Conquer (3):** Quick Select, Count Inversions, Maximum Subarray
- **Strings (3):** Naive String Matching, Knuth–Morris–Pratt, Z Algorithm
- **Backtracking (4):** Subset Generation, Permutation Generation, N-Queens, Sudoku Solver
- **Data Structures (14):** Stack, Queue, Singly Linked List, Doubly Linked List, Deque, Binary Search Tree, AVL Tree, Red-Black Tree, Segment Tree, Fenwick Tree, Binary Heap, Trie, Hash Table, Union-Find

### Keyboard shortcuts

| Key                | Action                                              |
| ------------------ | --------------------------------------------------- |
| Space              | Play or pause                                       |
| Left / Right       | Previous or next step                               |
| Home / End         | First or last step                                  |
| R                  | Restart                                             |
| Ctrl+Z / Ctrl+Y    | Undo or redo a change to the input                  |
| Tab, then Enter    | Focus a vertex or edge, then apply the current mode |
| Arrows on a vertex | Move it (Select mode)                               |
| Delete             | Remove the focused vertex or edge                   |
| Escape             | Cancel an unfinished edge or selection              |
| Ctrl+K / Cmd+K     | Search and commands, on every page                  |

Shortcuts are ignored while you type in a field, and can be turned off in the settings.

## Getting started

Requires Node.js 22 or later.

```bash
git clone https://github.com/Kuklani7/Algorithm-Visualizer.git
cd Algorithm-Visualizer
npm install
npm run dev
```

Open <http://localhost:3000>. No account, API key or database is needed. Optional parts are listed in
[`.env.example`](.env.example).

## Commands

| Command                  | Purpose                                     |
| ------------------------ | ------------------------------------------- |
| `npm run dev`            | Start the development server                |
| `npm run build`          | Create a production build                   |
| `npm start`              | Serve the production build                  |
| `npm test`               | Run the unit tests                          |
| `npm run test:e2e`       | Build, then run the browser tests in Chrome |
| `npm run test:reference` | Check the Python reference code             |
| `npm run typecheck`      | Check types                                 |
| `npm run lint`           | Run ESLint                                  |
| `npm run format`         | Format with Prettier                        |

## How it works

Every algorithm is a plain TypeScript function that records steps. Everything else reads that record.

```mermaid
flowchart LR
  input[Your input] --> check[Check] --> run[Algorithm] --> history[Recorded steps]
  history --> see[Visualization and playback]
  history --> compare[Comparison]
  history --> learn[Questions and exercises]
  history --> export[Pictures and reports]
```

Benchmarks are the exception: they time separate implementations that record nothing, because recording
would distort the result.

**Technology:** Next.js (App Router), React, TypeScript in strict mode, Tailwind CSS, Zustand, D3, Zod and
Motion. Tested with Vitest, fast-check, React Testing Library, Playwright and axe.

## Documentation

- **Overview:** [project summary](docs/project-summary.md), [architecture](docs/architecture.md),
  [testing](docs/testing.md), [progress](PROGRESS.md), [changes](CHANGELOG.md), [roadmap](ROADMAP.md)
- **Engines:** [algorithm registry](docs/algorithm-registry.md),
  [visualization](docs/visualization-engine.md), [comparison](docs/comparison-engine.md),
  [benchmarks](docs/benchmarking.md) with their [methodology](docs/benchmark-methodology.md) and
  [workers](docs/web-workers.md), [counterexamples](docs/counterexample-engine.md),
  [challenges](docs/challenge-system.md), [recommendations](docs/recommendation-engine.md)
- **Data:** [sessions and sharing](docs/session-sharing.md), [storage](docs/storage.md),
  [security and privacy](docs/security.md)
- **Quality:** [accessibility](docs/accessibility.md), [performance](docs/performance.md),
  [audit](docs/implementation-audit.md), [release checklist](docs/release-checklist.md)
- **Setup:** [Vercel](docs/vercel-deployment.md), [Supabase](docs/supabase-setup.md),
  [AI tutor](docs/ai-tutor-setup.md), [analytics](docs/analytics.md)
- **Contributing:** [guide](CONTRIBUTING.md), [adding an algorithm](docs/adding-an-algorithm.md),
  [security reports](SECURITY.md)

## Limits

- Inputs are small so that drawings stay readable, for example 16 vertices or 24 values.
- Running times describe one browser on one device. They do not rank algorithms in general.
- A search that finds no counterexample does not prove that a strategy is correct.
- Tested in Chrome. Firefox, Safari and screen readers have not been tested.

## License

No license has been chosen yet, so all rights are reserved.
