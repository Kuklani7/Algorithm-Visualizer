type Edge = { to: number; weight: number };

/** Distances in an acyclic graph. Weights may be negative. */
export function dagShortestPaths(graph: Edge[][], source: number): number[] {
  const order: number[] = [];
  const visited = graph.map(() => false);
  const visit = (u: number) => {
    visited[u] = true;
    for (const { to } of graph[u]) if (!visited[to]) visit(to);
    order.push(u);
  };
  visit(source);

  const distance = graph.map(() => Infinity);
  distance[source] = 0;
  for (const u of order.reverse())
    for (const { to, weight } of graph[u])
      distance[to] = Math.min(distance[to], distance[u] + weight);
  return distance;
}
