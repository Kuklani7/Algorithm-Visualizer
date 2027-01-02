# Benchmarking

`/benchmark` measures running times in the visitor's browser. This page describes the parts.
[Benchmark methodology](benchmark-methodology.md) explains how the numbers are taken and what they mean,
and [Web Workers](web-workers.md) describes the protocol.

| Path                                     | Responsibility                                                  |
| ---------------------------------------- | --------------------------------------------------------------- |
| `src/benchmark/raw/`                     | The algorithms as plain code, without steps or explanations     |
| `src/benchmark/families.ts`              | Problems: their data, sizes, algorithms and how answers compare |
| `src/benchmark/datasets.ts`              | Seeded input data                                               |
| `src/benchmark/config.ts`                | Settings, presets, limits and the time estimate                 |
| `src/benchmark/engine.ts`                | Counting, calibrating, warming up and timing                    |
| `src/benchmark/worker.ts`, `protocol.ts` | The worker and its checked messages                             |
| `src/benchmark/controller.ts`            | Starts, watches, cancels and replaces the worker                |
| `src/benchmark/statistics.ts`            | Median, percentiles, deviation and speedup                      |
| `src/benchmark/complexity.ts`            | How well a growth function fits the operation counts            |
| `src/benchmark/experiment.ts`            | The stored format, and CSV and JSON export and import           |
| `src/storage/database.ts`                | IndexedDB, with memory as a fallback                            |

## Why there is separate raw code

The visualized algorithms record a step for each operation. Timing them would measure the recorder. The
raw versions do the same work without it, and take an optional counter object. Timed runs pass `null`.
`tests/benchmark-cores.test.ts` checks every raw version against an independent result.

## Adding an algorithm

1. Write the function in `src/benchmark/raw/`. It receives the input and `ops`, which may be null, and
   returns its answer.
2. Add a core to a family in `families.ts` with its complexity. Set `maxSize` if it is slow or recursive.
3. Run `node scripts/vitest.mjs run tests/benchmark`.

## Limits

A run has at most 6 algorithms, 20 sizes and 50 trials, and is refused when its estimated time is above
five minutes. Each timed batch has a time limit. An algorithm that exceeds it is left out at the larger
sizes, and the others continue.

## Saved experiments

Completed experiments are saved in IndexedDB in the browser. Cancelled ones are shown but not saved. An
experiment contains its configuration, seed, browser environment and every sample, so it can be exported,
imported, run again and compared with another. Imported files are checked with zod before they are used.
