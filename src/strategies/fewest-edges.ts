import { endpointsIssue, TRAVERSAL_LEGEND } from "@/algorithms/graph/traversal";
import { GraphTrace, graphField, tracePath } from "@/algorithms/shared/graph-trace";
import { SHORTEST_PATH_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { Queue } from "@/utils/queue";

/** BFS used as if the path with the fewest edges were also the cheapest. */
export const fewestEdges = defineAlgorithm({
  pseudocode: [
    "FEWEST-EDGES(G, s, t)",
    "  mark s; ENQUEUE(Q, s)",
    "  while Q is not empty",
    "    u ← DEQUEUE(Q)",
    "    for each unmarked neighbor v of u",
    "      mark v; prev[v] ← u; ENQUEUE(Q, v)",
    "  return the path to t and its cost",
  ],
  legend: [...TRAVERSAL_LEGEND.slice(0, 5), ["path", "Chosen path"]],
  fields: {
    graph: graphField(SHORTEST_PATH_EXAMPLE, {
      weighted: true,
      needsSource: true,
      needsTarget: true,
    }),
  },
  check: ({ graph }) => endpointsIssue(graph),
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const target = input.target ?? "";
    const t = new GraphTrace(input, recorder);
    const queue = new Queue<VertexId>();
    const previous = new Map<VertexId, VertexId>();
    const cost = new Map<VertexId, number>([[source, 0]]);
    const edges = new Map<VertexId, number>([[source, 0]]);
    const decisions: { step: number; vertex: VertexId; cost: number }[] = [];
    let steps = 0;
    const step = (details: Parameters<GraphTrace["step"]>[0]) => {
      steps++;
      t.step({
        ...details,
        views: [
          t.sequence("Queue", queue.toArray(), "front → back"),
          t.table("Paths found", {
            Edges: (id) => edges.get(id)?.toString() ?? "–",
            Cost: (id) => cost.get(id)?.toString() ?? "–",
          }),
        ],
      });
    };
    queue.enqueue(source);
    t.paint(source, "frontier");
    t.note(source, "0");
    step({ op: "Initialize", lines: [1, 2], text: `The search starts at ${t.name(source)}.` });
    for (let u = queue.dequeue(); u !== undefined; u = queue.dequeue()) {
      t.paint(u, "current");
      step({ op: "Dequeue", lines: [3, 4], text: `${t.name(u)} is next in the queue.` });
      for (const { vertex: v, edge, weight } of t.neighbors(u)) {
        if (cost.has(v)) continue;
        const total = (cost.get(u) ?? 0) + weight;
        cost.set(v, total);
        edges.set(v, (edges.get(u) ?? 0) + 1);
        previous.set(v, u);
        queue.enqueue(v);
        t.paint(v, "frontier");
        t.note(v, String(total));
        decisions.push({ step: steps, vertex: v, cost: total });
        step({
          op: "Discover",
          lines: [5, 6],
          text: `${t.name(v)} is reached with ${edges.get(v)} ${edges.get(v) === 1 ? "edge" : "edges"}, and its path is fixed. The cost ${total} is not compared with other paths.`,
          vars: { u: t.name(u), v: t.name(v), w: weight },
        });
        t.paintEdge(edge, "done");
      }
      t.paint(u, "done");
    }
    const path = cost.has(target) ? tracePath(previous, source, target) : null;
    const total = cost.get(target) ?? Infinity;
    const shown = path && t.showPath(path);
    step({
      op: "Finished",
      lines: [7],
      text: path
        ? "No path has fewer edges. Whether one is cheaper was never checked."
        : `No path leads to ${t.name(target)}.`,
      result: path ? `${shown}, total cost ${total}` : `No path to ${t.name(target)}`,
    });
    return { path, cost: total, decisions };
  },
});
