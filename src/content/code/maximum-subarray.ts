/** The largest sum of a connected, nonempty part. Divide and conquer, O(n log n). */
export function maximumSubarray(a: readonly number[], low = 0, high = a.length - 1): number {
  if (low === high) return a[low];
  const middle = (low + high) >> 1;
  const reach = (start: number, step: 1 | -1, end: number) => {
    let [sum, best] = [0, -Infinity];
    for (let i = start; i !== end + step; i += step) {
      sum += a[i];
      best = Math.max(best, sum);
    }
    return best;
  };
  return Math.max(
    maximumSubarray(a, low, middle),
    maximumSubarray(a, middle + 1, high),
    reach(middle, -1, low) + reach(middle + 1, 1, high), // Crosses the middle.
  );
}
