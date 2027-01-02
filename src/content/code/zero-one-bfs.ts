type Edge = { to: number; weight: 0 | 1 };

/** Shortest distances when every weight is 0 or 1. */
export function zeroOneBfs(graph: Edge[][], source: number): number[] {
  const distance = graph.map(() => Infinity);
  distance[source] = 0;
  // Two stacks replace the deque: vertices at the current distance and at the next one.
  let current = [source];
  let next: number[] = [];
  for (let d = 0; current.length > 0; d++) {
    while (current.length > 0) {
      const u = current.pop()!;
      if (distance[u] !== d) continue; // A shorter path was found in the meantime.
      for (const { to, weight } of graph[u]) {
        if (d + weight < distance[to]) {
          distance[to] = d + weight;
          (weight === 0 ? current : next).push(to);
        }
      }
    }
    [current, next] = [next, current];
  }
  return distance;
}
