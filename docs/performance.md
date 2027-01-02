# Performance

## Measurements

Lighthouse 13.9 on 2027-01-02, against the production build on the same computer (Windows 11, desktop
processor), median of three runs. "Mobile" is the simulation of Lighthouse with a slower processor and
network. Results on other devices and over a real network will differ.

| Page                             | Profile | Performance |    LCP | Blocking time | Layout shift | Transfer |
| -------------------------------- | ------- | ----------: | -----: | ------------: | -----------: | -------: |
| `/`                              | Desktop |         100 | 0.25 s |          0 ms |         0.00 |  460 KiB |
| `/algorithms/graphs/dijkstra`    | Desktop |         100 | 0.25 s |          0 ms |         0.04 |  524 KiB |
| `/playground?algorithm=dijkstra` | Desktop |          99 | 0.21 s |          0 ms |         0.07 |  558 KiB |
| `/compare`                       | Desktop |         100 | 0.25 s |          0 ms |         0.00 |  496 KiB |
| `/`                              | Mobile  |         100 | 0.91 s |         48 ms |         0.00 |  433 KiB |
| `/algorithms/graphs/dijkstra`    | Mobile  |          99 | 0.91 s |         93 ms |         0.00 |  523 KiB |
| `/playground?algorithm=dijkstra` | Mobile  |          95 | 0.76 s |        213 ms |         0.08 |  507 KiB |
| `/compare`                       | Mobile  |          99 | 0.91 s |        127 ms |         0.00 |  524 KiB |

Blocking time depends on what else the computer is doing. In an earlier series, while other programs were
working, single mobile runs had up to 2,200 ms and performance scores down to 71. Lighthouse's own measure of
the processor was then about a third of its value in the runs above.

Accessibility, best practices and SEO are 100 on all four pages.

## What keeps it fast

- Pages are built ahead of time. Only pages that read the query are rendered on request.
- Code is split by page, category of algorithm and kind of drawing. The explorer loads no algorithms.
- Histories store changes with a full copy every 32 steps, and end at 5,000 steps. Drawing a step reads one
  state.
- Long lists are virtual. Benchmarks and searches run in workers and can be cancelled.
- The command palette, dialogs, the QR code, Supabase and the tutor are loaded when they are used.
- Panels take their place before the algorithm is loaded, so that the page does not jump.

## Limits

The input limits keep drawings readable and steps quick: 16 vertices, 24 values (32 for searching),
80 operations per data structure. Larger sizes belong to the benchmark, which runs separate code without
steps.

To measure again: `npm run build`, `npm start`, then `npx lighthouse http://localhost:3000`.
