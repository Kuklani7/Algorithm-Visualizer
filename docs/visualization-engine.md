# Visualization engine

## Steps

An algorithm calls `recorder.step(() => ({ ... }))` at each meaningful operation. A step contains:

- `op`, `lines` and `text`: the name of the operation, the pseudocode lines and the explanation
- `formula`: the current comparison or recurrence with its numbers
- `vars` and `counters`
- `views`: what to draw
- `result`: the answer, on the last step

Steps are passed as functions. With `silentRecorder` they are never built, which is how data structures
replay the operations before the last one, and how tests check answers quickly.

## History

`TraceRecorder` stores every 32nd step whole and only the changes in between. `history.at(i)` starts from
the checkpoint before `i`, or from the last step read if that is closer, and applies the changes. Going
backward therefore gives exactly the same state as going forward; there is no undo logic in algorithms.

`history.summaries` lists the operation and text of every step without rebuilding any.

An execution may have 5000 steps. Beyond that, the user is asked for a smaller input. The limits of the
fields are chosen so that this does not happen in practice, and a test checks the largest inputs.

## Views

| Kind       | Shows                                             | Used by                             |
| ---------- | ------------------------------------------------- | ----------------------------------- |
| `graph`    | Vertices and edges, drawn over the user's layout  | Graph algorithms                    |
| `array`    | Cells or bars, pointers, ranges                   | Sorting, searching, heaps, stacks   |
| `table`    | Rows and columns; cells can explain their value   | Dynamic programming, distances      |
| `sequence` | A queue, stack or order                           | Graph algorithms, scheduling        |
| `tree`     | Trees and forests                                 | Recursion, search trees, Union-Find |
| `timeline` | Bars over time                                    | Scheduling                          |
| `grid`     | A field of cells                                  | A\*, grid paths                     |
| `buckets`  | Labeled lists                                     | Hash table, radix sort, components  |
| `linked`   | Nodes that keep their place while pointers change | Linked list                         |
| `text`     | Text with highlighted parts                       | Strings and codes                   |

A view with `slot: "stage"` is drawn in the main area. Others appear below the playback controls.

## Tones

Views use tones, not colors: `idle`, `frontier`, `current`, `compare`, `done`, `path`, `bad`, `off`, and
`g0` to `g7` for groups. `globals.css` defines each for both themes. A tone also has a shape, such as a
ring, a badge or a dashed outline, so that nothing depends on color alone.

## Helpers

`src/algorithms/shared/` keeps implementations short:

- `GraphTrace` remembers vertex and edge tones and builds queues and tables from them.
- `ArrayTrace` performs swaps, comparisons and counters.
- `recursion-tree`, `dp-table`, `heap-view` and `intervals` cover their patterns.
- `defineStructure` turns a list of operations into an algorithm.

## Playback

`engine/playback.ts` has pure functions from one playback state to the next. `usePlaybackTimer` calls
`tick` while playing and clears its timer on every change of state, speed or page.
