# Practice and challenges

The logic is in `src/learning/` and is pure, apart from `activity.ts`, which stores the results. The
components are in `src/components/learn/`.

## Predict the next step

`predictions.ts` runs the real algorithm on a seeded input and looks for steps before a decision. A rule
per algorithm turns the steps before and after it into a question, so the right answer comes from the
execution. The page shows only the step before the decision until the question is answered. Only the first
attempt counts for the score.

## Manual execution

An exercise in `manual/` is a chain of positions. A position has a prompt, options, all valid answers and a
function that returns the next position. Ties are accepted either way, also where AlgoScope would choose
differently. Positions are immutable, so undo returns to the previous one. Mistakes and shown answers stay
in the score after an undo.

## Challenges

`challenges/` contains 46 challenges: 16 for beginners, 19 intermediate and 11 advanced. A `Challenge`
creates an `Instance` from a seed, with a statement, a figure, hints, an explanation and `check`.

- `check` validates the answer against the problem. Any shortest path or any minimum spanning tree is
  accepted, not only the stored solution.
- Hints have three levels: the concept, what to look at, and what to do. The solution is a
  separate button, and using it does not count as solving the challenge.

To add one, append it to a file in `challenges/`. `tests/learning.test.ts` creates every challenge from many
seeds, checks that the stored solution is accepted and that wrong answers are refused.

## Correctness

`correctness.ts` has an invariant and an argument for ten algorithms. `check(step, values)` evaluates the
invariant on the current step of a real run. The page separates this example from the proof: an
invariant that held in one run is not proven by it.

## Progress

`activity.ts` stores each result as an event in IndexedDB. `progress.ts` derives all numbers on the
dashboard from the events, so there are no counters that could disagree. Progress can be exported, imported
without duplicates and deleted. Nothing is uploaded.
