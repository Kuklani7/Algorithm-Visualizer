# Storage

Everything stays in the browser unless someone signs in on a site with
[synchronization](supabase-setup.md).

| Place          | Contents                                                       |
| -------------- | -------------------------------------------------------------- |
| `localStorage` | Settings, favorites, recent visits, whether the tour was shown |
| IndexedDB      | The stores below, in the database `algoscope`                  |

| Store         | Contents                                         |
| ------------- | ------------------------------------------------ |
| `experiments` | Benchmark results                                |
| `progress`    | Event log of learning activity                   |
| `workspaces`  | Saved sessions with name, tags and favorite mark |
| `notes`       | Notes and bookmarks                              |
| `exercises`   | Exercises built on the instructor page           |
| `recovery`    | The last playground state                        |
| `sync`        | What both sides had at the last synchronization  |

## Rules

- `database.ts` is the only file that talks to IndexedDB. It has one upgrade function. A new store raises
  `VERSION` and is added there; existing data is kept.
- Each list is a `createCollection(store, schema)`. Records are checked when they are read. Records that
  are damaged or from another version are kept but not shown, and the page says how many there are.
- If IndexedDB is missing or blocked, as in some private windows, data is kept in memory and the page says
  that it will be gone afterwards.
- If the storage is full, the change is not lost silently: the page shows the reason.

## Automatic saving

A workspace that has been saved once is saved again shortly after every change. The toolbar shows whether
it is saved. Separately, the last state of the playground is written to `recovery` and offered on the next
visit. Both stop when automatic saving is turned off in the settings.

## Files

Workspaces, notes, exercises, experiments and progress can be exported as JSON. Imports are limited to
5 MB and checked completely before anything is written. Imported workspaces get new ids, so they never
replace existing ones. Cells in CSV files that a spreadsheet would run as a formula are neutralized.

"Delete all local data" in the settings clears all stores and every `localStorage` key of AlgoScope.
