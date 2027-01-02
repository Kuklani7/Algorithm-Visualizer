type Edge = { to: number; weight: number };

/** Distances for nonnegative weights. This version needs O(V²), which suits dense graphs. */
export function dijkstra(graph: Edge[][], source: number): number[] {
  const distance = graph.map(() => Infinity);
  const isFinal = graph.map(() => false);
  distance[source] = 0;
  for (;;) {
    let u = -1;
    for (let v = 0; v < graph.length; v++)
      if (!isFinal[v] && distance[v] < Infinity && (u === -1 || distance[v] < distance[u])) u = v;
    if (u === -1) return distance;
    isFinal[u] = true;
    for (const { to, weight } of graph[u])
      distance[to] = Math.min(distance[to], distance[u] + weight);
  }
}
