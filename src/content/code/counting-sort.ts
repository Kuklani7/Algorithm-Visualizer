/** Returns a sorted copy of whole numbers. The range from smallest to largest should be small. */
export function countingSort(a: readonly number[]): number[] {
  if (a.length === 0) return [];
  const smallest = Math.min(...a);
  const position = Array<number>(Math.max(...a) - smallest + 1).fill(0);
  for (const x of a) position[x - smallest]++;
  for (let v = 1; v < position.length; v++) position[v] += position[v - 1];
  const sorted = Array<number>(a.length);
  // From right to left, so that equal values keep their order.
  for (let i = a.length - 1; i >= 0; i--) sorted[--position[a[i] - smallest]] = a[i];
  return sorted;
}
