/** The first index whose value is not less than target. */
export function lowerBound(a: readonly number[], target: number): number {
  let low = 0;
  let high = a.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (a[middle] < target) low = middle + 1;
    else high = middle;
  }
  return low;
}
