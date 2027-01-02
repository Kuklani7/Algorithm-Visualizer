/** Tells whether positive integers can be split into two groups with equal sums. */
export function canPartition(numbers: readonly number[]): boolean {
  const total = numbers.reduce((a, b) => a + b, 0);
  if (total % 2 === 1) return false;
  const half = total / 2;
  const reachable = Array<boolean>(half + 1).fill(false);
  reachable[0] = true;
  for (const number of numbers)
    // Downward, so that no number is used twice.
    for (let s = half; s >= number; s--) reachable[s] ||= reachable[s - number];
  return reachable[half];
}
