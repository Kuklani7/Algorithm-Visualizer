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
- `layout.spec.ts` checks widths from 360 to 1920 pixels in both themes, panels and reduced motion.

They use the installed Google Chrome. With the `CI` variable set, they use Playwright's Chromium, which
needs `npx playwright install chromium` first. To run one file: `npx playwright test graph-editor`.

## Reference code

The Java and Python code in the articles is tested separately, because the app does not execute it.
Java needs JDK 21:

```bash
javac -d build src/content/code/*.java tests/reference/ReferenceCodeTest.java
java -cp build ReferenceCodeTest
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request: install, type check, lint, unit tests
and build, and in a second job the reference code tests. The browser tests are not part of CI; run them
locally before merging changes to the interface.
