/** Strongly connected components with two depth-first searches. */
export function kosaraju(graph: number[][]): number[][] {
  const reversed: number[][] = graph.map(() => []);
  graph.forEach((neighbors, u) => neighbors.forEach((v) => reversed[v].push(u)));

  const search = (edges: number[][], starts: number[]): number[][] => {
    const visited = edges.map(() => false);
    const groups: number[][] = [];
    const visit = (u: number, group: number[]) => {
      visited[u] = true;
      for (const v of edges[u]) if (!visited[v]) visit(v, group);
      group.push(u); // In the order of finishing.
    };
    for (const u of starts) {
      if (visited[u]) continue;
      const group: number[] = [];
      visit(u, group);
      groups.push(group);
    }
    return groups;
  };
  const finished = search(
    graph,
    graph.map((_, v) => v),
  ).flat();
  return search(reversed, finished.reverse());
}
