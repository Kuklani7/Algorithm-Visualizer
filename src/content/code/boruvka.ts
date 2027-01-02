type Edge = { from: number; to: number; weight: number };

/** The edges of a minimum spanning forest. */
export function boruvka(vertices: number, edges: Edge[]): Edge[] {
  const parent = Array.from({ length: vertices }, (_, v) => v);
  const find = (v: number): number => (parent[v] === v ? v : (parent[v] = find(parent[v])));
  const forest: Edge[] = [];
  for (;;) {
    const cheapest = new Map<number, Edge>();
    for (const edge of edges) {
      const [a, b] = [find(edge.from), find(edge.to)];
      if (a === b) continue;
      for (const root of [a, b]) {
        const known = cheapest.get(root);
        // Strictly less: among equal weights the first edge wins everywhere.
        if (!known || edge.weight < known.weight) cheapest.set(root, edge);
      }
    }
    if (cheapest.size === 0) return forest;
    for (const edge of cheapest.values()) {
      const [a, b] = [find(edge.from), find(edge.to)];
      if (a === b) continue; // Both ends chose this edge.
      parent[a] = b;
      forest.push(edge);
    }
  }
}
