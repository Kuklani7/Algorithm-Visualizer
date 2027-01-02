/** An index of target in a sorted array, or -1. */
export function jumpSearch(a: readonly number[], target: number): number {
  const block = Math.max(1, Math.floor(Math.sqrt(a.length)));
  let start = 0;
  while (start + block < a.length && a[start + block - 1] < target) start += block;
  for (let i = start; i < Math.min(start + block, a.length); i++) if (a[i] === target) return i;
  return -1;
}
