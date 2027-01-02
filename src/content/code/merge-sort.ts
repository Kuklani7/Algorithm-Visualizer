/** Returns a sorted copy. Equal values keep their order. */
export function mergeSort(a: readonly number[]): number[] {
  if (a.length <= 1) return [...a];
  const middle = a.length >> 1;
  const left = mergeSort(a.slice(0, middle));
  const right = mergeSort(a.slice(middle));
  const merged: number[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length)
    merged.push(left[i] <= right[j] ? left[i++] : right[j++]);
  return [...merged, ...left.slice(i), ...right.slice(j)];
}
