/** The largest sum without two neighboring values. */
export function houseRobber(values: readonly number[]): number {
  let withoutLast = 0;
  let best = 0;
  for (const value of values) [withoutLast, best] = [best, Math.max(best, withoutLast + value)];
  return best;
}
