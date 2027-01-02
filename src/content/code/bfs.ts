/** Distance in edges from source to every vertex. Unreachable vertices get Infinity. */
export function bfs(graph: number[][], source: number): number[] {
  const distance = graph.map(() => Infinity);
  distance[source] = 0;
  const queue = [source];
  for (const u of queue) {
    for (const v of graph[u]) {
      if (distance[v] === Infinity) {
        distance[v] = distance[u] + 1;
        queue.push(v); // The loop also visits entries that are added while it runs.
      }
    }
  }
  return distance;
}
