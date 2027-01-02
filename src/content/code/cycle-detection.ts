export function hasDirectedCycle(graph: number[][]): boolean {
  const state = graph.map((): "new" | "active" | "done" => "new");
  const visit = (u: number): boolean => {
    state[u] = "active";
    // An edge to an active vertex leads back into the current path.
    const found = graph[u].some((v) => state[v] === "active" || (state[v] === "new" && visit(v)));
    state[u] = "done";
    return found;
  };
  return graph.some((_, u) => state[u] === "new" && visit(u));
}

/** For graphs without parallel edges. */
export function hasUndirectedCycle(graph: number[][]): boolean {
  const visited = graph.map(() => false);
  const visit = (u: number, parent: number): boolean => {
    visited[u] = true;
    return graph[u].some((v) => v !== parent && (visited[v] || visit(v, u)));
  };
  return graph.some((_, u) => !visited[u] && visit(u, -1));
}
