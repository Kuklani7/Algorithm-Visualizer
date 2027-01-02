type Interval = { start: number; end: number };

/** As many intervals as possible that do not overlap. */
export function intervalScheduling(intervals: readonly Interval[]): Interval[] {
  let free = -Infinity;
  return [...intervals]
    .sort((a, b) => a.end - b.end)
    .filter(({ start, end }) => {
      if (start < free) return false;
      free = end;
      return true;
    });
}
