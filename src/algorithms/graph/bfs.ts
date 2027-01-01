import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { TRAVERSAL_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { Queue } from "@/utils/queue";
import { finishTraversal, sourceIssue, TRAVERSAL_LEGEND } from "./traversal";

export const bfs = defineAlgorithm({
  pseudocode: [
    "BFS(G, s)",
    "  mark s discovered; dist[s] ← 0",
    "  Q ← empty queue; ENQUEUE(Q, s)",
    "  while Q is not empty",
    "    u ← DEQUEUE(Q); append u to order",
    "    for each neighbor v of u, A to Z",
    "      if v is not discovered",
    "        mark v discovered; parent[v] ← u",
    "        dist[v] ← dist[u] + 1",
    "        ENQUEUE(Q, v)",
    "    mark u processed",
  ],
  legend: TRAVERSAL_LEGEND,
  fields: { graph: graphField(TRAVERSAL_EXAMPLE, { needsSource: true }) },
  check: ({ graph }) => sourceIssue(graph),
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const t = new GraphTrace(input, recorder);
    const queue = new Queue<VertexId>();
    const dist = new Map<VertexId, number>();
    const order: VertexId[] = [];

    const step = (details: Parameters<GraphTrace["step"]>[0], u?: VertexId, v?: VertexId) =>
      t.step({
        ...details,
        ...(u && { vars: { u: t.name(u), v: t.name(v), "dist[u]": dist.get(u) ?? 0 } }),
        views: [
          t.sequence("Queue", queue.toArray(), "front → back"),
          t.sequence("Traversal order", order),
          t.sequence("Visited vertices", dist.keys()),
        ],
      });
    const discover = (id: VertexId, distance: number) => {
      dist.set(id, distance);
      t.paint(id, "frontier");
      t.note(id, `d=${distance}`);
    };

    discover(source, 0);
    step({
      op: "Initialize",
      lines: [1, 2],
      text: `Start at vertex ${t.name(source)}. It is marked as discovered at distance 0.`,
    });
    queue.enqueue(source);
    step({
      op: "Enqueue",
      lines: [3],
      text: `Vertex ${t.name(source)} has been added to the queue.`,
    });

    for (let u = queue.dequeue(); u !== undefined; u = queue.dequeue()) {
      const name = t.name(u);
      t.paint(u, "current");
      order.push(u);
      step(
        {
          op: "Dequeue",
          lines: [4, 5],
          text: `Vertex ${name} has been removed from the queue. Its neighbors are examined next.`,
        },
        u,
      );

      for (const { vertex: v, edge } of t.neighbors(u)) {
        step(
          {
            op: "Examine edge",
            lines: [6],
            text: `Examining the edge from ${name} to ${t.name(v)}.`,
            active: edge,
          },
          u,
          v,
        );
        if (dist.has(v)) {
          step(
            {
              op: "Skip",
              lines: [7],
              text: `Vertex ${t.name(v)} has already been discovered, so it is not added again.`,
              active: edge,
            },
            u,
            v,
          );
          continue;
        }
        const distance = (dist.get(u) ?? 0) + 1;
        discover(v, distance);
        t.paintEdge(edge, "done");
        queue.enqueue(v);
        step(
          {
            op: "Discover",
            lines: [7, 8, 9, 10],
            text: `Vertex ${t.name(v)} has not been discovered, so it is added to the queue at distance ${distance}.`,
          },
          u,
          v,
        );
      }
      t.paint(u, "done");
      step(
        {
          op: "Process",
          lines: [11],
          text: `Every neighbor of ${name} has been examined, so ${name} is fully processed.`,
        },
        u,
      );
    }

    const text = finishTraversal(t, source, dist);
    step({ op: "Finished", lines: [4], text, result: `Order: ${t.names(order).join(" → ")}` });
    return { order, dist };
  },
});
