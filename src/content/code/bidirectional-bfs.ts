/** Fewest edges between two vertices of an undirected graph, or -1. */
export function bidirectionalBfs(graph: number[][], source: number, target: number): number {
  if (source === target) return 0;
  const from = new Map([[source, 0]]);
  const to = new Map([[target, 0]]);
  let near = { distance: from, frontier: [source] };
  let far = { distance: to, frontier: [target] };
  while (near.frontier.length > 0 && far.frontier.length > 0) {
    // Expand the smaller frontier by one whole level.
    if (near.frontier.length > far.frontier.length) [near, far] = [far, near];
    const next: number[] = [];
    let best = Infinity;
    for (const u of near.frontier) {
      const d = near.distance.get(u)! + 1;
      for (const v of graph[u]) {
        const other = far.distance.get(v);
        if (other !== undefined) best = Math.min(best, d + other);
        if (!near.distance.has(v)) {
          near.distance.set(v, d);
          next.push(v);
        }
      }
    }
    if (best < Infinity) return best;
    near.frontier = next;
  }
  return -1;
}
