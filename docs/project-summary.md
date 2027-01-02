# Project summary

For portfolios, applications and interviews. Every number can be checked in this repository.

## In two sentences

AlgoScope is an interactive website that runs 66 algorithms and 14 data structures on input the user builds,
and shows and explains every operation in both directions. Comparisons, practice questions, exports and
classroom tools are derived from the same recorded executions, so they cannot disagree with the
visualization.

## In about 100 words

AlgoScope helps students see why an algorithm takes its next step. Users draw graphs, type arrays or operate
data structures, and replay each execution with synchronized state, pseudocode and explanations. They can
compare algorithms on one input, measure running times in a Web Worker, and search for inputs that break
plausible greedy strategies. Learning paths, 46 challenges and an exercise builder turn executions into
practice. Inputs are shared as compressed links without a server, and everything is saved in the browser. It is
built with Next.js, React and strict TypeScript, and tested with unit, property-based, accessibility and
browser tests.

## Architecture

Algorithms are pure TypeScript functions that record steps. A step contains typed views, and renderers know
views, not algorithms. Histories store changes with a full copy every 32 steps, which makes going backward exact
and cheap. Sessions hold inputs only and are checked when they are opened. See [architecture.md](architecture.md).

## Technically challenging parts

1. **Playing backward exactly**, for 80 entries, without undo logic in any of them.
2. **Honest benchmarks:** coarse clocks, warm-up, alternating order, and counting separated from timing.
3. **Counterexample search:** differential testing, minimizing, and finding the first decision that cannot be
   repaired.
4. **Checking answers that are not unique**, such as any minimum spanning tree or any valid traversal order.
5. **Links from strangers:** limits while unpacking, schemas, and the checks of every input field.
6. **Synchronization with three states**, so that deletions and conflicts are recognized.

## Tradeoffs

| Decision                             | Gain                                   | Cost                                        |
| ------------------------------------ | -------------------------------------- | ------------------------------------------- |
| Record everything, then play         | Exact backward steps, simple renderers | Inputs have to be small                     |
| Separate algorithms for benchmarks   | Times without the cost of recording    | Two implementations that tests must compare |
| Input in the link, no server         | No costs, no stored data               | Long inputs need a file                     |
| Data in the browser by default       | Works without an account               | Does not follow the user to other devices   |
| Inline scripts allowed in the policy | Pages can be built ahead of time       | A weaker content security policy            |

## Stack

Next.js, React, TypeScript, Tailwind CSS, Zustand, D3, Zod, Motion, Web Workers, IndexedDB. Vitest, fast-check,
React Testing Library, Playwright, axe, GitHub Actions. Optional: Supabase, Claude API, Vercel Analytics.

## Measured

- Lighthouse on the production build, median of three local runs: performance 99 to 100 on desktop and 95 to
  100 in the mobile simulation, on four pages. Accessibility, best practices and SEO 100. Details are in
  [performance.md](performance.md).
- 80 catalog entries in 9 categories, 320 reference implementations in four languages.
- 1119 unit tests and 166 browser tests.

## Limitations

See [PROGRESS.md](../PROGRESS.md#known-limitations). The most important ones: small inputs, tested in Chrome only,
no test with a screen reader, and optional services that were not run against the real thing.

## What could follow

See [ROADMAP.md](../ROADMAP.md).

## Resume bullets

- Built AlgoScope, a Next.js and TypeScript platform that visualizes 66 algorithms and 14 data structures on
  user-built input, with exact forward and backward playback from delta-compressed execution histories.
- Designed a benchmark engine in Web Workers with warm-up, interleaved trials and percentile statistics, and a
  counterexample engine that refutes 16 flawed strategies by differential testing and input minimization.
- Verified the platform with 1119 unit and property-based tests, 166 browser tests and automated
  accessibility checks in CI, and reached Lighthouse performance scores of 95 or higher in local tests.

## Topics for interviews

- Why store changes with checkpoints instead of every state, or instead of undo operations?
- How do you test that a visualization is correct?
- Why can a running time in a browser be misleading, and what can be done about it?
- How do you check an answer when several are right?
- What can go wrong when a website opens data from a link?
- How do you tell a deleted record from a new one when two devices synchronize?
- When is a greedy strategy optimal, and how do you find a counterexample?
