/** Maximum flow for a matrix of capacities, which is not changed. */
export function edmondsKarp(capacity: number[][], source: number, sink: number): number {
  const residual = capacity.map((row) => [...row]);
  let flow = 0;
  for (;;) {
    const previous = new Map([[source, source]]);
    const queue = [source];
    for (const u of queue)
      residual[u].forEach((free, v) => {
        if (free > 0 && !previous.has(v)) {
          previous.set(v, u);
          queue.push(v);
        }
      });
    if (!previous.has(sink)) return flow;

    const path: [number, number][] = [];
    for (let v = sink; v !== source; v = previous.get(v)!) path.push([previous.get(v)!, v]);
    const bottleneck = Math.min(...path.map(([u, v]) => residual[u][v]));
    for (const [u, v] of path) {
      residual[u][v] -= bottleneck;
      residual[v][u] += bottleneck; // This much can be taken back later.
    }
    flow += bottleneck;
  }
}
