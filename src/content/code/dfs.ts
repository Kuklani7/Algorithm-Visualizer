/** The vertices reachable from source, in the order of their discovery. */
export function dfs(graph: number[][], source: number): number[] {
  const order: number[] = [];
  const discovered = graph.map(() => false);
  const visit = (u: number) => {
    discovered[u] = true;
    order.push(u);
    for (const v of graph[u]) if (!discovered[v]) visit(v);
  };
  visit(source);
  return order;
}
