/** The best value and the indices of the chosen items. */
export function knapsack(weights: number[], values: number[], capacity: number) {
  const n = weights.length;
  const best = Array.from({ length: n + 1 }, () => Array<number>(capacity + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      best[i][w] = best[i - 1][w];
      if (weights[i - 1] <= w)
        best[i][w] = Math.max(best[i][w], values[i - 1] + best[i - 1][w - weights[i - 1]]);
    }
  }
  const items: number[] = [];
  for (let i = n, w = capacity; i > 0; i--) {
    if (best[i][w] === best[i - 1][w]) continue;
    items.unshift(i - 1);
    w -= weights[i - 1];
  }
  return { value: best[n][capacity], items };
}
