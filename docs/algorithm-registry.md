# Algorithm registry

An entry has four parts, all keyed by the same id. The id is also its address.

| Part           | File                                     | Loaded                   |
| -------------- | ---------------------------------------- | ------------------------ |
| Metadata       | `src/algorithms/catalog.ts`              | With the landing page    |
| Implementation | `src/algorithms/loaders.ts` → category   | When the entry is opened |
| Article        | `src/content/*.ts`                       | At build time            |
| Reference code | `src/content/code/<id>.{java,py,cpp,ts}` | At build time            |

`AlgorithmId` is derived from the keys of `CATALOG`. The loaders and the articles are typed as records
over that union, so a missing part is a type error. A missing code file fails the build.

## Metadata

`AlgorithmInfo` in `src/types/algorithm.ts` holds the name, category, difficulty, description, time and
space, preconditions, main view and related entries.

- `alsoIn` lists an entry under further categories without duplicating it. Its address stays under
  `category`.
- All counts in the interface are computed from the catalog.
- An entry belongs in the catalog only when it is complete.

## Implementation

`AlgorithmModule` contains:

| Property     | Purpose                                                     |
| ------------ | ----------------------------------------------------------- |
| `pseudocode` | Lines. Steps refer to them by number, starting at 1         |
| `legend`     | What each color means in this algorithm                     |
| `facts`      | Optional definitions, such as a DP state and its recurrence |
| `fields`     | The input, with defaults and limits                         |
| `check`      | Optional rules about meaning, such as "no negative weights" |
| `run`        | Reports steps to a recorder and returns the raw answer      |

## Fields

| Type         | Input                  | Limits                                    |
| ------------ | ---------------------- | ----------------------------------------- |
| `int`        | A whole number         | `min`, `max`                              |
| `ints`       | A list of numbers      | Length and range; `sorted` for searching  |
| `text`       | A string               | `maxLength`                               |
| `select`     | One of several options |                                           |
| `toggle`     | On or off              |                                           |
| `rows`       | A table of items       | Rows, and a range per column              |
| `matrix`     | A grid of costs        | Rows, columns, range                      |
| `grid`       | Walls, start and goal  | Rows, columns                             |
| `graph`      | A graph                | `maxVertices`; which endpoints are needed |
| `operations` | A log of operations    | `maxLength`                               |

`engine/validate.ts` checks them, and `components/inputs/` draws an editor for each.

## Issues

`check()` returns an `Issue` when the algorithm cannot run:

- `message` says what is wrong, naming the offending part where possible.
- `suggestions` are algorithms that accept the input.
- `fixes` are changes the user can apply with a button. Nothing is changed before that.
