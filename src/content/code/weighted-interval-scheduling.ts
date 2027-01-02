type Interval = { start: number; end: number; weight: number };

/** The largest total weight of intervals that do not overlap. */
export function weightedIntervalScheduling(intervals: readonly Interval[]): number {
  const sorted = [...intervals].sort((a, b) => a.end - b.end);
  const best = [0];
  sorted.forEach(({ start, weight }, i) => {
    // Binary search for the number of intervals that end by the start of this one.
    let low = 0;
    let high = i;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sorted[middle].end <= start) low = middle + 1;
      else high = middle;
    }
    best.push(Math.max(best[i], best[low] + weight));
  });
  return best.at(-1)!;
}
