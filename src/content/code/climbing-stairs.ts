/** Number of ways to climb n steps, one or two at a time. */
export function climbingStairs(n: number): number {
  let [ways, next] = [1, 1];
  for (let i = 0; i < n; i++) [ways, next] = [next, ways + next];
  return ways;
}
