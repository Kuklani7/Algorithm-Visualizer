/** O(n log n): keeps the smallest possible last value for every length. */
export function longestIncreasingSubsequence(a: readonly number[]): number[] {
  const last: number[] = []; // Index of the last element of the best sequence per length.
  const previous = a.map(() => -1);
  a.forEach((value, i) => {
    let low = 0;
    let high = last.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (a[last[middle]] < value) low = middle + 1;
      else high = middle;
    }
    if (low > 0) previous[i] = last[low - 1];
    last[low] = i;
  });
  const sequence: number[] = [];
  for (let i = last.at(-1) ?? -1; i !== -1; i = previous[i]) sequence.unshift(a[i]);
  return sequence;
}
