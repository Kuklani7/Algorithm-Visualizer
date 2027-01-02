type Edge = { from: number; to: number; weight: number };

/** Minimum spanning tree of a connected graph. graph[u] lists the edges that leave u. */
export function prim(graph: Edge[][]): Edge[] {
  const inTree = graph.map(() => false);
  const cheapest = graph.map((): Edge | null => null);
  const tree: Edge[] = [];
  let u = 0;
  for (;;) {
    inTree[u] = true;
    for (const edge of graph[u]) {
      const known = cheapest[edge.to];
      if (!inTree[edge.to] && (!known || edge.weight < known.weight)) cheapest[edge.to] = edge;
    }
    let next: Edge | null = null;
    for (const edge of cheapest)
      if (edge && !inTree[edge.to] && (!next || edge.weight < next.weight)) next = edge;
    if (!next) return tree;
    tree.push(next);
    u = next.to;
  }
}
