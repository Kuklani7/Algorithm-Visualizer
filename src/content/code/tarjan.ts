/** Strongly connected components with one depth-first search. */
export function tarjan(graph: number[][]): number[][] {
  const index = graph.map(() => -1);
  const low = graph.map(() => 0);
  const onStack = graph.map(() => false);
  const stack: number[] = [];
  const components: number[][] = [];
  let next = 0;
  const visit = (u: number) => {
    index[u] = low[u] = next++;
    stack.push(u);
    onStack[u] = true;
    for (const v of graph[u]) {
      if (index[v] === -1) {
        visit(v);
        low[u] = Math.min(low[u], low[v]);
      } else if (onStack[v]) {
        low[u] = Math.min(low[u], index[v]);
      }
    }
    if (low[u] !== index[u]) return;
    const component = stack.splice(stack.lastIndexOf(u)); // u is the root of a component.
    for (const v of component) onStack[v] = false;
    components.push(component);
  };
  graph.forEach((_, u) => index[u] === -1 && visit(u));
  return components;
}
