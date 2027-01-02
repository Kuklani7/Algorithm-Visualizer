/** The index of the first occurrence, or -1. */
export function linearSearch(a: readonly number[], target: number): number {
  for (let i = 0; i < a.length; i++) if (a[i] === target) return i;
  return -1;
}
