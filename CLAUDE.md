# AlgoScope

Interactive algorithm visualizer. Phase 1 covers BFS and DFS. Later phases are in `ROADMAP.md`; do
not start them unless asked.

## Commands

- `npm run dev`, `npm run build`, `npm start`
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run format`

Before calling work finished, run tests, typecheck, lint and build.

## Architecture

Data flows one way: `graph + algorithm + start` → `run()` → `ExecutionHistory` → `step` → rendering.

- `src/algorithms/` and `src/engine/` are pure TypeScript. ESLint blocks React, DOM and store imports.
- `src/engine/playback.ts` holds pure transitions. `usePlaybackTimer` owns the only playground timer.
- `src/store/playground-store.ts` is the only place that runs algorithms for the playground. Every
  structural change goes through `withExecution`, which rebuilds the history and stops playback.
  Moving a vertex deliberately does not.
- `src/components/visualization/graph-scene.tsx` draws any graph at any step. The home page and the
  playground share it.

## Adding a graph algorithm

1. Create `src/algorithms/graph/<id>.ts` exporting an `AlgorithmDefinition`. Traversals can reuse
   `TraversalState`; others can use `TraceRecorder` directly.
2. Add the id to `AlgorithmId` and the definition to `ALGORITHMS`.
3. Add its text to `ALGORITHM_CONTENT`; the type checker requires it.
4. Add tests. The shared suite in `tests/traversals.test.ts` runs for every registered algorithm, so
   split it if the new algorithm is not a single-source traversal.

Rules for `run()`:

- Deterministic: visit neighbors alphabetically, using `buildAdjacencyList`.
- Return an empty history when there is no valid source.
- Every step has at least one pseudocode line and a full-sentence explanation.

## Design decisions

- **Snapshots, not events.** Graphs are capped at 16 vertices, so full snapshots are cheap and make
  backward navigation exact. Consumers use only `length` and `at(i)`, so event replay can replace
  `SnapshotHistory` later.
- **DFS is recursive** so that it matches its pseudocode. The vertex cap bounds the depth.
- **Vertex ids are their labels.** Deleted letters are reused.
- **Theme** is a class on `<html>`, set by an inline script before first paint. CSS chooses the icon,
  so nothing about the theme is rendered in React.
- **Status is never color alone.** Rings, badges, dashes and thickness repeat it.
- **TypeScript 6.0 and ESLint 9** are pinned because `eslint-config-next` 16 does not support
  TypeScript 7, and ESLint 9 is the safer match for its plugins.
- **`scripts/vitest.mjs`** normalizes the drive letter. In a `c:\` terminal on Windows, Vitest is
  otherwise loaded twice and every suite fails.

## Conventions

- Use color tokens from `globals.css` (`bg-surface`, `text-muted`), never raw colors.
- Icon-only controls use `IconButton`, which provides the label and tooltip.
- Every visible control must work. No placeholders and no invented statistics.
