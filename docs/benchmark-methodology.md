# Benchmark methodology

## Procedure

For every size, the worker does the following:

1. Generates one input from the seed. All algorithms get copies of the same input.
2. Runs each algorithm once with counters to count operations and check the answer. This run is not
   timed.
3. Finds a batch size. A batch is a number of executions timed together, long enough for the clock to
   resolve it.
4. Runs the warm-ups, so that the browser has compiled the code.
5. Runs the trials. The algorithms take turns, and another one goes first in each round, so that a
   disturbance or a fixed order does not always hit the same algorithm.

Inputs are copied before the clock starts. The result is kept, so the compiler cannot remove the work.
A sample is the batch time divided by the number of executions.

## The clock

Browsers round `performance.now()` for security. The worker measures the smallest step it can observe
first. A sample counts as reliable when its batch lasted at least 20 steps. Otherwise it is marked, and it
is left out of speedups.

## Statistics

- No sample is removed, including outliers.
- The median is the main value, because one interruption barely changes it. The mean, minimum, maximum,
  standard deviation (divided by n − 1), 25th, 75th and 95th percentiles are in the table.
- Percentiles use linear interpolation between ranks, as in NumPy and R by default.
- Speedup is the median of the baseline divided by the other median.

## Operation counts and complexity

Times and operation counts are always shown separately. Counts are exact and reproducible from the
seed; times are neither.

The complexity panel fits growth functions to the operation counts. A good fit over a few sizes is
consistent with a complexity class. It does not prove it, and it says nothing about other inputs.

## What the results do not show

- They describe this implementation in this browser on this device, not the algorithm in general.
- Energy saving, other tabs, temperature and garbage collection change the times.
- Small differences between medians may be noise. Look at the spread and repeat the run.
- JavaScript numbers and arrays have other costs than those in Java or C++.

For this reason, no test and no text in AlgoScope claims that one algorithm is always faster.
