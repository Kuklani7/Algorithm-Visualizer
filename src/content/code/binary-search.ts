/** An index of target in a sorted array, or -1. */
export function binarySearch(a: readonly number[], target: number): number {
  let low = 0;
  let high = a.length - 1;
  while (low <= high) {
    const middle = low + Math.floor((high - low) / 2);
    if (a[middle] === target) return middle;
    if (a[middle] < target) low = middle + 1;
    else high = middle - 1;
  }
  return -1;
}
