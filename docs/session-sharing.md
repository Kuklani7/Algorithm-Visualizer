# Sessions and sharing

A session describes what to run, never the result. Opening one runs the algorithm again, so a link stays
small and cannot show a state that the algorithm would not produce.

| Kind             | Contains                                   | Opens                        |
| ---------------- | ------------------------------------------ | ---------------------------- |
| `playground`     | Algorithm, input, step, speed              | `/playground`, `/embed/<id>` |
| `comparison`     | Problem, chosen algorithms, input, step    | `/compare`                   |
| `counterexample` | Problem, strategy, input                   | `/counterexamples`           |
| `benchmark`      | Settings, without results                  | `/benchmark`                 |
| `exercise`       | The whole exercise, including its solution | `/exercise`                  |

## Format

`src/session/schema.ts` defines the format with zod. `codec.ts` turns a session into JSON, compresses it
with deflate and writes it into the URL fragment:

```text
https://<origin>/playground#session=<base64url>
```

- The origin is the one the app is running on. No domain is built in.
- Browsers do not send the fragment to the server, so an input never appears in server logs.
- Links over 8,000 characters are not offered, because some programs cut them off. The dialog offers a
  file instead, which can be opened on the page for saved workspaces.
- `v` is the version. A session from a newer version is refused with that reason. When the format changes,
  raise `SESSION_VERSION` and convert older data in `parseSession`.

## Checks when opening

1. The encoded text may have 300,000 characters and unpack to at most 200,000 bytes. Unpacking stops at
   the limit, so a small link cannot fill the memory.
2. zod checks the structure. Unknown algorithms are refused.
3. `values.ts` checks every value against the field of the algorithm, with the same limits as the input
   panel.

Nothing from a link is executed, and all of it is shown as text by React. If a check fails, the page says
why and shows its example.

## What people are told

The share dialog says that everyone with the link can see the input. Notes are only included when someone
ticks the box for them. Exercises for students contain the solution, and the instructor page says so.

## Embeds

`/embed/<algorithm>` shows one visualization for other websites. It reads only its address:

| Parameter         | Effect                               |
| ----------------- | ------------------------------------ |
| `theme`           | `light` or `dark`                    |
| `step`            | The step to start at, counted from 1 |
| `explanation=off` | Hides the text below the controls    |
| `#session=…`      | An own input                         |

Saved workspaces, notes and progress are never read there. Only these routes may be framed; see
[security.md](security.md).
