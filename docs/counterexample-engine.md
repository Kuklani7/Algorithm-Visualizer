# Counterexample engine

`/counterexamples` looks for inputs on which a plausible strategy fails. It uses differential testing:
run the strategy and a correct algorithm on the same input and compare the quality of the answers.

```mermaid
flowchart LR
  gen[Generate input] --> fair{Valid for both?}
  fair -- no --> gen
  fair -- yes --> judge[judge: run both, compare]
  judge -- equally good --> gen
  judge -- worse --> found[Counterexample]
  found --> min[Minimize]
  found --> decision[Find the decisive step]
```

`src/counterexamples/problems.ts` contains nine problems with 16 flawed strategies:

| Problem                      | Flawed strategies                                  | Compared with         |
| ---------------------------- | -------------------------------------------------- | --------------------- |
| Coin change                  | Largest coin first                                 | Dynamic programming   |
| 0/1 knapsack                 | Highest value, lowest weight, highest ratio        | Dynamic programming   |
| Interval scheduling          | Earliest start, shortest, fewest conflicts         | Earliest finish first |
| Weighted interval scheduling | Earliest finish, weights ignored                   | Dynamic programming   |
| Negative edges               | Dijkstra without its check                         | Bellman-Ford          |
| Weighted shortest paths      | Breadth-first search, weights ignored              | Dijkstra              |
| Searching unsorted data      | Binary search without its check                    | Linear search         |
| Cache replacement            | First in first out, least recently used            | Farthest in future    |
| Quick sort pivots            | First, last, median of three (too slow, not wrong) | Merge sort            |

The flawed strategies are in `src/strategies/`. They are not in the catalog, so they never appear as
algorithms of the playground.

## Searching

Inputs are random from a seed, listed from small to large, or taken from stored examples. Random sizes
grow during the search, because small counterexamples are easier to understand. The search stops after
a number of attempts, a time limit, or enough results. If it finds nothing, the page says:

> No counterexample was found within the selected search limits.

That is not a proof of correctness, and the page does not present it as one.

## Judging

`judge` compares objective values, not the chosen items, because several answers can be optimal. It also
returns the **decisive step**: the first one after which the strategy can no longer reach the best
result. This is found by solving what remains after each decision. The first visible difference between
two traces would often be harmless.

## Minimizing

`minimizeCounterexample` tries simpler inputs: fewer items first, then smaller numbers. It keeps one if
the strategy still fails on it, and repeats. An input counts as simpler only if its size, then the sum of
its numbers, is smaller, so the process always ends. The result is called "locally minimized" when no
single simplification works any more. A smaller counterexample of another shape may still exist.

## Adding a problem

Implement `CounterexampleProblem` (`types.ts`) and add it to `PROBLEMS`. `tests/counterexamples.test.ts`
then checks that the stored examples fail, that a search finds a failure reproducibly, and that
minimizing keeps the failure.
