type Interval = { start: number; end: number };

/** Fewest rooms for all intervals: the largest number that overlap at one time. */
export function intervalPartitioning(intervals: readonly Interval[]): number {
  const starts = intervals.map((i) => i.start).sort((a, b) => a - b);
  const ends = intervals.map((i) => i.end).sort((a, b) => a - b);
  let released = 0;
  let rooms = 0;
  for (const start of starts) {
    if (ends[released] <= start)
      released++; // A room is free again.
    else rooms++;
  }
  return rooms;
}
