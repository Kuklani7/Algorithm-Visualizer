type Edge = { from: number; to: number; weight: number };

/** The edges of a minimum spanning forest. */
export function kruskal(vertices: number, edges: Edge[]): Edge[] {
  const parent = Array.from({ length: vertices }, (_, v) => v);
  const find = (v: number): number => {
    while (parent[v] !== v) {
      parent[v] = parent[parent[v]];
      v = parent[v];
    }
    return v;
  };
  const sorted = [...edges].sort((a, b) => a.weight - b.weight);
  return sorted.filter(({ from, to }) => {
    const [a, b] = [find(from), find(to)];
    parent[a] = b;
    return a !== b;
  });
}
