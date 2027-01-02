# Implementation audit

Made before and during the completion of the project, finished on 2027-01-02. Importance: **critical** breaks
correctness or safety, **high** misleads or blocks a main task, **medium** affects some people or uses,
**low** is cosmetic.

Status: **done** means implemented and covered by an automatic check named in the last column. **Partly
verified** means that the code around a service is tested, but not the service.

## What existed before

| Feature              | Expected behavior                       | Found                                       | Importance | Correction                                         | Status | Verified by                         |
| -------------------- | --------------------------------------- | ------------------------------------------- | ---------- | -------------------------------------------------- | ------ | ----------------------------------- |
| 59 catalog entries   | Right answers, exact backward steps     | Correct against independent solutions       | –          | None needed                                        | Done   | `registry`, `*-algorithms`, catalog |
| Algorithm link       | Opens the named algorithm               | An unknown name silently opened another one | High       | The page says so and links to the list             | Done   | `pages.spec`                        |
| Custom input         | Survives a reload                       | Was lost                                    | High       | Saved workspaces and recovery                      | Done   | `journeys.spec` 7                   |
| Sharing              | A link opens the same state             | Missing                                     | High       | Sessions in the address                            | Done   | `sessions.test`, `journeys.spec` 2  |
| Reference code       | Four languages                          | Java and Python                             | Medium     | C++ and TypeScript, tested like the others         | Done   | `tests/reference`, CI               |
| Contrast             | 4.5 to 1 for text                       | Line numbers and secondary texts below it   | Medium     | Transparency removed                               | Done   | `accessibility.spec`                |
| Names of drawings    | Names on elements that allow them       | Edges had a name without a role             | Medium     | Role added                                         | Done   | `accessibility.spec`                |
| Small targets        | 24 pixels or enough distance            | Related links and a button in a table       | Low        | Larger areas                                       | Done   | `accessibility.spec`                |
| Layout while loading | Nothing jumps                           | Panels appeared late, shift of 0.30         | Medium     | Panels take their place first, at most 0.08 now    | Done   | Lighthouse                          |
| Errors               | An explanation and a way on             | The default page of the framework           | Medium     | Error pages for pages and the whole application    | Done   | Build, by reading                   |
| Security headers     | Framing and foreign scripts are blocked | None were set                               | High       | Policy and headers, tested for both kinds of pages | Done   | `app.test`, `pages.spec`            |
| CI                   | Includes the browser tests              | Left them out                               | Medium     | A job with Chromium and a report on failure        | Done   | CI                                  |

## What was added

| Feature                      | Expected behavior                                            | Status          | Verified by                                                                  |
| ---------------------------- | ------------------------------------------------------------ | --------------- | ---------------------------------------------------------------------------- |
| 21 further entries           | Like all others                                              | Done            | Brute force and defining properties, `catalog.spec`                          |
| Maximum flow                 | Respects capacities, conserves flow, equals the smallest cut | Done            | `graph-algorithms.test`                                                      |
| Red-black, segment, Fenwick  | Keep their invariants after any operations                   | Done            | `data-structures.test`                                                       |
| Sessions, files, embeds      | Same result after a round trip, harmful data refused         | Done            | `sessions.test`, `journeys.spec`, `pages.spec`                               |
| Workspaces, notes, settings  | Survive a reload, can be exported and deleted                | Done            | `sessions.test`, `journeys.spec` 5 and 7, `pages.spec`                       |
| Exports                      | Every entry can be drawn, text is escaped                    | Done            | `app.test`, `pages.spec`                                                     |
| Complexity reference         | Agrees with the catalog                                      | Done            | Built from it, `pages.spec`, `accessibility.spec`                            |
| Learning paths               | Only existing tasks, progress from activity                  | Done            | `app.test`, `journeys.spec` 6                                                |
| Presentation mode            | Steps, annotations, QR code                                  | Done            | `pages.spec`, `accessibility.spec`. The QR code was not scanned with a phone |
| Exercise builder             | Every valid answer is accepted                               | Done            | `exercises.test`, `components.test`, `journeys.spec` 8                       |
| Classroom in one browser     | Students follow, answers are counted                         | Done            | `classroom.test`, `journeys.spec` 8                                          |
| Classroom across devices     | The same through Supabase                                    | Partly verified | Rules tested, service not                                                    |
| Synchronization              | Nothing is overwritten without asking                        | Partly verified | `sync.test`, service not                                                     |
| AI tutor                     | Off by default, limited, the key stays on the server         | Partly verified | `tutor.test`, service not                                                    |
| Statistics                   | Off by default, only the path                                | Partly verified | `app.test`, service not                                                      |
| Command palette, tour        | Keyboard, offered once                                       | Done            | `journeys.spec` 9, `pages.spec`                                              |
| Installation and offline use | Opened pages work, others say so                             | Done            | `pwa.spec`. The update message was not tested automatically                  |
| Link previews                | Show real executions                                         | Done            | Looked at all 81 pictures                                                    |

## Open

No critical or high problems are known. What is not verified is listed under
[known limitations](../PROGRESS.md#known-limitations) and in the
[release checklist](release-checklist.md).
