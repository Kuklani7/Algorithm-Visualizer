/** Tells whether some of the nonnegative values add up to target. */
export function subsetSum(values: readonly number[], target: number): boolean {
  const reachable = Array<boolean>(target + 1).fill(false);
  reachable[0] = true;
  for (const value of values)
    for (let s = target; s >= value; s--) reachable[s] ||= reachable[s - value];
  return reachable[target];
}
