# AlgoScope

**Build. Visualize. Compare. Understand.**

AlgoScope runs algorithms and data structures on input you build, and shows every operation: what is
stored, which line of pseudocode is executing, and why it comes next. You can step forward and
backward, scrub the timeline, or let it play.

Developed by Rachit Kuklani, Computer Science student and Algorithms Teaching Assistant at the
University at Buffalo.

## What is included

50 algorithms and 9 data structures:

| Category            | Count | Entries                                                                                                                                                                                                                                                                                                |
| ------------------- | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Graph Algorithms    |    16 | Breadth-First Search, Depth-First Search, Bidirectional BFS, 0-1 BFS, Dijkstra's Algorithm, Bellman-Ford, Floyd-Warshall, A* Pathfinding, Prim's Algorithm, Kruskal's Algorithm, Connected Components, Bipartite Checking, Cycle Detection, Topological Sort, Kosaraju's Algorithm, Tarjan's Algorithm |
| Sorting             |     8 | Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort, Counting Sort, Radix Sort                                                                                                                                                                                              |
| Searching           |     5 | Linear Search, Binary Search, Lower Bound, Upper Bound, Jump Search                                                                                                                                                                                                                                    |
| Dynamic Programming |    12 | Fibonacci Numbers, Climbing Stairs, House Robber, 0/1 Knapsack, Longest Common Subsequence, Longest Increasing Subsequence, Edit Distance, Coin Change, Subset Sum, Unique Paths, Minimum Path Sum, Weighted Interval Scheduling                                                                       |
| Greedy Algorithms   |     6 | Interval Scheduling, Interval Partitioning, Fractional Knapsack, Huffman Coding, Minimizing Maximum Lateness, Offline Caching                                                                                                                                                                          |
| Divide and Conquer  |     3 | Quick Select, Count Inversions, Maximum Subarray                                                                                                                                                                                                                                                       |
| Data Structures     |     9 | Stack, Queue, Singly Linked List, Binary Search Tree, AVL Tree, Binary Heap, Trie, Hash Table, Union-Find                                                                                                                                                                                              |

Some entries, such as merge sort, belong to two categories. The app lists them in both; this table
counts them once.

## Features

- **Graph editor:** weights, directed and undirected edges, start and target, renaming, undo and
  redo, zoom, automatic layout, 12 example graphs, seeded random graphs, JSON import and export, and
  the adjacency list, matrix and edge list next to the drawing.
- **Other inputs:** arrays, strings, item and interval tables, cost grids, a wall editor for A\*, and
  operations for each data structure.
- **Clear refusals:** if an algorithm cannot run on your input, AlgoScope says why and offers a fix or
  a suitable algorithm. It never changes the input by itself.
- **Playback:** step, jump, scrub, five speeds from 0.25x to 4x, and a clickable execution history.
- **Synchronized state:** variables, counters, queues, tables, recursion trees and pseudocode.
- **An article for every entry:** intuition, worked example, complexity, correctness argument, common
  mistakes, edge cases, applications, and reference code in Java and Python.
- **Compare:** 2 to 4 algorithms side by side on the same input, in step or independent, with the
  operations each one counted. 27 suggested comparisons in 14 problems.
- **Benchmark:** real running times from a Web Worker, operation counts, statistics, charts and the fit to
  the theory for 43 implementations in 12 problems. Experiments are saved in the browser and exported
  as CSV or JSON.
- **Counterexamples:** choose one of 16 plausible but flawed strategies, search for an input that breaks
  it, minimize the input, and see the decision that cannot be repaired.
- **Practice:** predict the next step of 20 algorithms, run 11 by hand, or solve 40 challenges with three
  levels of hints.
- **Correctness:** ten invariants, checked on every step of a real run, next to the actual argument.
- **Recommendation:** a few questions lead to a suitable algorithm, with its assumptions and alternatives.
- **Dashboard:** progress, accuracy by area and recent activity. It stays in your browser.
- **Explorer** with search, filters, favorites and recent visits, stored in your browser.
- **Dark and light themes**, fullscreen, collapsible panels, keyboard control and reduced motion.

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

Shortcuts are ignored while you type in a field.

## Getting started

Requires Node.js 22 or later.

```bash
git clone https://github.com/Kuklani7/Algorithm-Visualizer.git
cd Algorithm-Visualizer
npm install
npm run dev
```

Open <http://localhost:3000>. No account, API key or database is needed.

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

## Technology

Next.js (App Router), React, TypeScript in strict mode, Tailwind CSS, Zustand, D3 (zoom, selection
and force layout), Zod, Motion and Lucide. Benchmarks and searches use Web Workers, and results are kept
in IndexedDB. Tested with Vitest, fast-check and Playwright.

## Documentation

- [Architecture](docs/architecture.md)
- [Algorithm registry](docs/algorithm-registry.md)
- [Visualization engine](docs/visualization-engine.md)
- [Adding an algorithm](docs/adding-an-algorithm.md)
- [Comparison engine](docs/comparison-engine.md)
- [Benchmarking](docs/benchmarking.md), its [methodology](docs/benchmark-methodology.md) and
  [Web Workers](docs/web-workers.md)
- [Counterexample engine](docs/counterexample-engine.md)
- [Practice and challenges](docs/challenge-system.md)
- [Recommendation engine](docs/recommendation-engine.md)
- [Testing](docs/testing.md)
- [Progress](PROGRESS.md) and [roadmap](ROADMAP.md)

## Deploying to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Keep the detected Next.js settings and deploy. No environment variables are needed.

The build downloads IBM Plex from Google Fonts and self-hosts it, so building needs network access.
