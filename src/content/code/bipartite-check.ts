/** Side 0 or 1 for every vertex, or null if there is an odd cycle. */
export function twoColoring(graph: number[][]): number[] | null {
  const color = graph.map(() => -1);
  for (let start = 0; start < graph.length; start++) {
    if (color[start] !== -1) continue;
    color[start] = 0;
    const queue = [start];
    for (const u of queue) {
      for (const v of graph[u]) {
        if (color[v] === -1) {
          color[v] = 1 - color[u];
          queue.push(v);
        } else if (color[v] === color[u]) {
          return null;
        }
      }
    }
  }
  return color;
}
