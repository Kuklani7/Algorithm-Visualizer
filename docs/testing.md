# Testing

| Command                  | What it runs                                           |
| ------------------------ | ------------------------------------------------------ |
| `npm test`               | Unit and property tests with Vitest and fast-check     |
| `npm run test:e2e`       | A production build, then browser tests with Playwright |
| `npm run test:reference` | The Python reference code                              |

## Unit tests

| File                                               | Covers                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `registry.test.ts`                                 | Every entry: steps, backward playback, determinism, input limits, links               |
| `traversals`, `graph-algorithms`                   | Graph algorithms against brute force and defining properties                          |
| `arrays.test.ts`                                   | Sorting, searching and divide and conquer                                             |
| `optimization.test.ts`                             | Dynamic programming and greedy algorithms against exhaustive search                   |
| `data-structures.test.ts`                          | Random operations against simple models, and structural invariants                    |
| `engine.test.ts`                                   | Recorder, history, patches, playback and validation                                   |
| `compare.test.ts`                                  | Every comparison, its metrics and synchronized playback                               |
| `benchmark-cores.test.ts`                          | The raw algorithms and generated data                                                 |
| `benchmark.test.ts`                                | Statistics, settings, timing with a fake clock, worker protocol, timeouts, cancelling |
| `counterexamples.test.ts`                          | Every strategy: stored examples, searching, minimizing                                |
| `learning.test.ts`, `guidance.test.ts`             | Questions, manual runs, challenges, recommendations, invariants                       |
| `storage.test.ts`                                  | IndexedDB, export and import, progress                                                |
| `strings-and-backtracking.test.ts`                 | String matching and backtracking against brute force                                  |
| `sessions.test.ts`                                 | Links and files for every algorithm, damaged data, saved workspaces, recovery         |
| `exercises.test.ts`                                | Every kind of built exercise, and refused definitions                                 |
| `app.test.ts`                                      | Learning paths, search, settings, highlighting, exports, headers, statistics          |
| `classroom.test.ts`                                | Rules of a room, late and foreign messages, the local transport                       |
| `sync.test.ts`, `tutor.test.ts`                    | The optional parts, without their services                                            |
| `components.test.tsx`                              | Controls, dialogs and the exercise player with React Testing Library                  |
| `graph-editing.test.ts`, `workspace-store.test.ts` | Editing, import, random graphs, undo, switching algorithms                            |

Expected results never come from the implementation under test. An optimal value is compared with
exhaustive search on small inputs, and a returned solution is also checked for validity.

No test claims that one algorithm is faster than another, because that depends on the machine. Timing code
is tested with a fake clock.

A failing property test prints a seed and the smallest counterexample it found.

## Browser tests

`tests/e2e/` runs against a production build on port 3100. The shared fixture fails a test on any
console error, warning or uncaught exception.

- `catalog.spec.ts` opens every entry, runs it to the end, steps back and checks its article.
- `playback`, `graph-editor`, `inputs` and `explorer` test the interactions.
- `compare-benchmark` and `learning` go through the other tools. They use the real workers, including
  cancelling a running benchmark, and check that results survive a reload.
- `journeys.spec.ts` contains ten complete journeys, among them sharing, saving, building an exercise, a
  classroom, the keyboard alone and a phone.
- `pages.spec.ts` checks the other pages at eight widths from 320 pixels, embeds, broken links, settings,
  the tour, presentation mode and exports.
- `accessibility.spec.ts` runs axe. `pwa.spec.ts` turns off the connection.
- `layout.spec.ts` checks widths from 360 to 1920 pixels in both themes, panels and reduced motion.

They use the installed Google Chrome. With the `CI` variable set, they use Playwright's Chromium, which
needs `npx playwright install chromium` first. To run one file: `npx playwright test graph-editor`.

## Reference code

The code in the articles is tested separately, because the app does not execute it. TypeScript is part of
`npm run typecheck`, which also runs in CI. Java needs JDK 21 and C++ a compiler for C++20:

```bash
javac -d build src/content/code/*.java tests/reference/ReferenceCodeTest.java
java -cp build ReferenceCodeTest
g++ -std=c++20 -Wall -fsanitize=address,undefined -I src/content/code tests/reference/reference_test.cpp -o build/reference_test
./build/reference_test
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request, in three jobs: type check, lint, unit tests
and build; the browser tests with Chromium; and the reference code in Python, Java and C++. If a browser
test fails, its report with screenshots and traces is kept for a week.

## Not covered

- Firefox, Safari and real phones. The phone journey uses an emulated one.
- Real screen readers.
- Supabase and the Claude API. Only the code around them is tested.
