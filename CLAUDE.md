# AlgoScope

Interactive algorithm visualizer: 66 algorithms and 14 data structures. Comparison, benchmarks,
counterexamples, practice, sharing and teaching tools are built on the same executions. Ideas are in
`ROADMAP.md`; do not start them unless asked. Details are in `docs/`.

## Commands

- `npm run dev`, `npm run build`, `npm start`
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run format`
- `npm run test:e2e` (builds first, needs Chrome; `E2E_BUILT=1` skips the build), `npm run test:reference` (needs Python)

Before calling work finished, run unit tests, typecheck, lint, build, and the browser tests if the UI
or an algorithm changed. One unit test file: `node scripts/vitest.mjs run tests/<name>`.

## Architecture

Data flows one way: `input values` → `execute()` → `ExecutionHistory` → `step.views` → renderers.

- `src/{algorithms,engine,strategies,compare,benchmark,counterexamples,learning,session,exercises,export,
tutor,classroom,sync}/` are pure TypeScript. ESLint blocks React, DOM and store imports.
- `catalog.ts` holds metadata only, because the landing page imports it. `loaders.ts` loads the code.
- An algorithm declares `fields`; the input panel and the validation are generated from them.
- A step contains typed views (`src/types/view.ts`). Renderers know views, never algorithms.
- `src/store/workspace-store.ts` is the only place that executes. Every change of input runs the
  algorithm again and stops playback. Moving a vertex deliberately does not.
- `usePlaybackTimer` owns the only workspace timer. `engine/playback.ts` holds pure transitions.
- `src/content/` is prose, imported by server components only. `src/content/code/` is reference code
  that is displayed but never executed by the app.
- `src/compare/` runs lanes on a shared input. Positions are derived from one clock (`sync.ts`).
- `src/benchmark/raw/` is separate code without steps. Only it may be timed. Timing and counting are
  different runs. Benchmarks and counterexample searches run in workers with zod-checked messages.
- `src/strategies/` holds flawed rules. They must be labeled and must never enter the catalog.
- `src/learning/` derives questions, answers and checks from real executions. Progress is an event log in
  IndexedDB (`activity.ts`, `src/storage/`); dashboard numbers are computed from it.

- `src/session/` is the only format for links, files and saved workspaces: inputs, never executions.
  Whatever comes from outside goes through `parseSession` and `parseValues`.
- `src/storage/collection.ts` is used for every saved list. `settings-store.ts` holds the settings;
  `utils/appearance.ts` applies them, also before first paint.
- `src/export/svg.ts` draws views again for pictures. `palette.ts` repeats the colors of `globals.css`,
  and a test compares them.
- Supabase, the tutor and analytics are off unless `data/feature-flags.ts` says otherwise. Without them no
  control for them may be visible, except that the classroom then connects tabs of one browser.
- Only `/embed/*` may be framed (`src/security-headers.ts`). It must not read anything saved.

To add an algorithm, follow `docs/adding-an-algorithm.md`. The type checker and
`tests/registry.test.ts` report most omissions.

## Rules for `run()`

- Deterministic: visit neighbors alphabetically; randomness only from a seed that is an input.
- Every step has an operation name, at least one pseudocode line and a full-sentence explanation. The
  last step has a `result`.
- Return the raw answer, so that tests can check it without reading views.
- Input that cannot be run is refused by `check()` with a reason, never repaired silently.

## Design decisions

- **Patches with checkpoints.** History stores changes and every 32nd step whole, up to 5000 steps.
- **Data structures are operation logs.** All but the last operation run silently, so undo, replay and
  switching options need no special code.
- **Vertex ids never change.** Labels can be renamed. Deleted letters are reused.
- **Input limits** keep drawings readable. They are part of the field and shown in the panel.
- **Theme** is a class on `<html>`, set by an inline script before first paint. CSS chooses the icon,
  so nothing about the theme is rendered in React.
- **Status is never color alone.** Rings, badges, dashes and thickness repeat it.
- **TypeScript 6.0 and ESLint 9** are pinned because `eslint-config-next` 16 does not support
  TypeScript 7, and ESLint 9 is the safer match for its plugins.
- **`scripts/vitest.mjs`** normalizes the drive letter. In a `c:\` terminal on Windows, Vitest is
  otherwise loaded twice and every suite fails.

## Conventions

- Use color tokens from `globals.css` (`bg-surface`, `text-muted`, `tone-*`), never raw colors.
- Icon-only controls use `IconButton`, which provides the label and tooltip. Near the right edge, give
  the tooltip `align: "end"`, because hidden tooltips still cause overflow.
- Never claim that an algorithm is always faster, or that a search without a result proves correctness.
- Every visible control must work. No placeholders and no invented statistics. Counts come from the
  catalog.
