/** Matrix i has p[i] rows and p[i + 1] columns. */
export function matrixChain(p: readonly number[]): { cost: number; order: string } {
  const n = p.length - 1;
  const cost = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const split = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let length = 2; length <= n; length++) {
    for (let i = 0; i + length <= n; i++) {
      const j = i + length - 1;
      cost[i][j] = Infinity;
      for (let k = i; k < j; k++) {
        const total = cost[i][k] + cost[k + 1][j] + p[i] * p[k + 1] * p[j + 1];
        if (total < cost[i][j]) [cost[i][j], split[i][j]] = [total, k];
      }
    }
  }
  const order = (i: number, j: number): string =>
    i === j ? `A${i + 1}` : `(${order(i, split[i][j])} ${order(split[i][j] + 1, j)})`;
  return { cost: cost[0][n - 1], order: order(0, n - 1) };
}
