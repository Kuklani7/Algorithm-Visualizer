type Edge = { from: number; to: number; weight: number };

/** Distances from source, or null if a negative cycle can be reached. */
export function bellmanFord(vertices: number, edges: Edge[], source: number): number[] | null {
  const distance = Array<number>(vertices).fill(Infinity);
  distance[source] = 0;
  for (let round = 1; round <= vertices; round++) {
    let changed = false;
    for (const { from, to, weight } of edges) {
      if (distance[from] + weight < distance[to]) {
        distance[to] = distance[from] + weight;
        changed = true;
      }
    }
    if (!changed) return distance;
  }
  return null; // Still improving after V rounds.
}
