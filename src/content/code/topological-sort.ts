/** Kahn's algorithm. Returns null if the graph has a cycle. */
export function topologicalSort(graph: number[][]): number[] | null {
  const incoming = graph.map(() => 0);
  for (const neighbors of graph) for (const v of neighbors) incoming[v]++;
  const order = graph.map((_, v) => v).filter((v) => incoming[v] === 0);
  for (const u of order) for (const v of graph[u]) if (--incoming[v] === 0) order.push(v);
  return order.length === graph.length ? order : null;
}
