/** The component number of every vertex of an undirected graph. */
export function connectedComponents(graph: number[][]): number[] {
  const component = graph.map(() => -1);
  let count = 0;
  graph.forEach((_, start) => {
    if (component[start] !== -1) return;
    const stack = [start];
    component[start] = count;
    while (stack.length > 0) {
      for (const v of graph[stack.pop()!]) {
        if (component[v] === -1) {
          component[v] = count;
          stack.push(v);
        }
      }
    }
    count++;
  });
  return component;
}
