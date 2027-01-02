/** Number of paths from the top left to the bottom right, moving right or down. */
export function uniquePaths(walls: boolean[][]): number {
  const paths = walls[0].map(() => 0);
  paths[0] = 1;
  for (const row of walls) {
    row.forEach((isWall, c) => {
      if (isWall) paths[c] = 0;
      else if (c > 0) paths[c] += paths[c - 1];
    });
  }
  return paths.at(-1)!;
}
