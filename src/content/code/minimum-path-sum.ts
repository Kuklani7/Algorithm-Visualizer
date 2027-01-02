/** The cheapest path from the top left to the bottom right, moving right or down. */
export function minimumPathSum(grid: number[][]): number {
  const cost = grid[0].map(() => Infinity);
  cost[0] = 0;
  for (const row of grid) {
    row.forEach((value, c) => {
      cost[c] = Math.min(cost[c], c > 0 ? cost[c - 1] : Infinity) + value;
    });
  }
  return cost.at(-1)!;
}
