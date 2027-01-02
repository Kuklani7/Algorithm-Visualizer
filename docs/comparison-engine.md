# Comparison engine

`/compare` runs two to four algorithms on the same input and plays the executions side by side. The
logic is in `src/compare/` and is pure TypeScript; `src/components/compare/` only draws it.

```mermaid
flowchart LR
  input[Shared input] --> lanes[runLane, once per algorithm]
  lanes --> history[ExecutionHistory per lane]
  history --> metrics[measure: counters per step]
  history --> sync[sync: shared clock to positions]
  metrics --> table[Counted operations]
  sync --> panels[Lane panels]
  metrics --> summary[summarize]
```

## Groups, lanes and presets

- A **group** (`groups.ts`) is a problem that several algorithms solve, with the fields of the shared
  input, the metrics worth comparing and notes about how the algorithms relate.
- A **lane** is one algorithm in a group. `fixed` holds options that belong to it, such as the pivot
  rule of quick sort. A lane with `isFlawed` can give wrong answers and is labeled that way.
- A **preset** names a group, its lanes and an interesting input. `/compare?preset=<id>` opens it.

Only algorithms that solve the same problem share a group, so that every comparison is meaningful. To
add an algorithm, add a lane to a group. `tests/compare.test.ts` runs every lane and preset and checks
that the correct lanes agree.

`runLane` gives each algorithm its own copy of the input. If an algorithm refuses the input, its panel
shows the reason and the others still run.

## Synchronization

| Mode          | Behavior                                                                    |
| ------------- | --------------------------------------------------------------------------- |
| Same step     | All panels are at the same step. One that finishes early waits at its end.  |
| Same progress | All panels are at the same percentage of their own run and finish together. |
| Independent   | Every panel has its own controls, timer and speed.                          |

The first two modes store only a shared clock, and `positions()` derives the step of each panel from
it. Going backward is therefore exact. All transitions in `sync.ts` are pure functions.

## Metrics

A metric is read from the recorded execution: a counter that the algorithm keeps, the number of steps
with a certain operation name, or the largest size a structure reached. A metric that an algorithm does
not have is shown as "not used", never as 0.

A step is an explained operation, not a unit of time. The page says so, and refers to the
[benchmark](benchmarking.md) for running times.
