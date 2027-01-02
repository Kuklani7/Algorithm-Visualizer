# Architecture

AlgoScope is a static Next.js site. There is no server state, database or account. Everything runs in
the browser, and data is kept there; see [storage.md](storage.md). Accounts, live classrooms, statistics and
an AI tutor are optional and hidden until they are configured.

```mermaid
flowchart TD
  input[Input panel, shared link, saved workspace] --> session[Session: inputs only]
  session --> check[Checked against the fields of the algorithm]
  check --> execute[execute]
  execute --> history[ExecutionHistory]
  history --> playground[Playground, embed, presentation, classroom]
  history --> compare[Comparison]
  history --> practice[Questions, exercises, invariants]
  history --> export[PNG, SVG, CSV, report]
  raw[Raw algorithms without steps] --> worker[Web Worker] --> benchmark[Benchmark]
```

## Data flow

```text
fields ──► input panel ──► values ──► execute() ──► ExecutionHistory ──► step ──► renderers
              ▲                          │                                 ▲
              └────── issue banner ◄── issue                      playback index
```

1. An algorithm declares its input as `fields`.
2. The store holds the current `values`. Every change calls `execute()`.
3. `execute()` checks the limits of the fields, then the algorithm's own `check()`, then runs it.
4. The result is either a history or an issue with a reason, suggestions and possible fixes.
5. The playback index selects a step. The step lists views, and each view has one renderer.

## Directories

| Directory              | Contents                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `src/algorithms/`      | Catalog, loaders, implementations by category, and `shared/` helpers                        |
| `src/engine/`          | Execution, validation, recorder, history and playback transitions                           |
| `src/strategies/`      | Flawed greedy rules and variants that are compared, but not in the catalog                  |
| `src/compare/`         | [Comparison engine](comparison-engine.md)                                                   |
| `src/benchmark/`       | [Benchmarks](benchmarking.md) and their [worker](web-workers.md)                            |
| `src/counterexamples/` | [Counterexample engine](counterexample-engine.md) and its worker                            |
| `src/learning/`        | [Practice, challenges](challenge-system.md) and [recommendations](recommendation-engine.md) |
| `src/session/`         | [Sessions](session-sharing.md): format, checks, links and files                             |
| `src/exercises/`       | Exercises that people build, as data, and how answers are checked                           |
| `src/export/`          | Pictures, tables and reports from a step or an execution                                    |
| `src/classroom/`       | Messages and rules of a room, and how they travel                                           |
| `src/sync/`            | Optional [synchronization](supabase-setup.md)                                               |
| `src/tutor/`           | Optional [AI tutor](ai-tutor-setup.md): messages, limits, instructions                      |
| `src/storage/`         | [IndexedDB](storage.md), and reading and writing files                                      |
| `src/store/`           | One Zustand store for input, execution, playback and editor state                           |
| `src/hooks/`           | Playback timer, shortcuts, graph viewport, stored lists                                     |
| `src/components/`      | Workspace, inputs, graph editor, renderers, explorer, article, landing page                 |
| `src/content/`         | Article text and the reference code in four languages                                       |
| `src/data/`            | Example graphs and site details                                                             |
| `src/types/`           | Shared types                                                                                |
| `src/utils/`           | Graph operations, layout, random generation, priority queue, Union-Find                     |
| `src/app/`             | Routes                                                                                      |

The folders that compute (`algorithms`, `engine`, `strategies`, `compare`, `benchmark`,
`counterexamples`, `learning`, `session`, `exercises`, `export`, `tutor`, `classroom`, `sync`) must not import React, the DOM or the store. ESLint enforces this,
which is why they can be tested in Node without a browser.

## Routes

| Route                                                                          | Rendering                                                |
| ------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `/`                                                                            | Static                                                   |
| `/playground?algorithm=<id>`                                                   | Dynamic, because it reads the query                      |
| `/algorithms`                                                                  | Static, filtered in the browser                          |
| `/algorithms/<category>`                                                       | Static, one page per category                            |
| `/algorithms/<category>/<slug>`                                                | Static, one page per entry, under its main category only |
| `/compare?preset=<id>`                                                         | Dynamic, because it reads the query                      |
| `/benchmark`, `/recommend`, `/dashboard`                                       | Static                                                   |
| `/counterexamples?problem=<id>&strategy=<id>`                                  | Dynamic                                                  |
| `/practice?mode=manual&algorithm=<id>`                                         | Dynamic                                                  |
| `/challenges?id=<id>`, `/correctness?algorithm=<id>`                           | Dynamic                                                  |
| `/learn`, `/learn/<path>`, `/complexity`                                       | Static                                                   |
| `/workspaces`, `/notes`, `/settings`, `/instructor`, `/exercise`, `/classroom` | Static, filled from the browser                          |
| `/embed/<algorithm>`                                                           | Static, the only pages that may be framed                |
| `/account`                                                                     | Not found unless Supabase is configured                  |
| `/api/tutor`                                                                   | Server, refuses everything unless it is configured       |
| `/sw.js`                                                                       | Static, with the version of the build                    |

## The store

`src/store/workspace-store.ts` is shared by the playground and the algorithm pages.

- `open(id)` loads the code of an algorithm. If the user opens another one meanwhile, the late answer
  is ignored.
- A graph the user has edited is carried over to the next graph algorithm. An untouched example is
  replaced by the example of that algorithm.
- Undo and redo work on whole `values`, so they cover every kind of input.
- Changing the input, opening another algorithm or leaving the page stops playback.

## Loading

Code is split by route, by category (`loaders.ts`) and by renderer (`view-renderer.tsx`). The catalog
is separate from the implementations so that the landing page and explorer load no algorithms except
the BFS and DFS shown there. Article text is rendered on the server.

## Memory

Histories are limited to 5000 steps and store changes instead of full copies. See
[visualization-engine.md](visualization-engine.md).

## Service worker

`src/app/sw.js/worker.js` is only used in production. Pages come from the network first and from the cache
without a connection; files with a hash in their name come from the cache. Only pages that were opened before
are available offline. A new version waits until the user chooses to reload.
