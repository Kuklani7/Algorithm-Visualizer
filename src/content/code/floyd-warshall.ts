/** weights[u][v] is Infinity without an edge. A negative diagonal entry marks a negative cycle. */
export function floydWarshall(weights: number[][]): number[][] {
  const distance = weights.map((row) => [...row]);
  const n = weights.length;
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        distance[i][j] = Math.min(distance[i][j], distance[i][k] + distance[k][j]);
  return distance;
}
