import {
  directionIssue,
  EMPTY_GRAPH_ISSUE,
  GraphTrace,
  graphField,
} from "@/algorithms/shared/graph-trace";
import { DAG_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { formatList } from "@/utils/format";

export const topologicalSort = defineAlgorithm({
  pseudocode: [
    "TOPOLOGICAL-SORT(G)",
    "  compute the in-degree of every vertex",
    "  Q ← all vertices with in-degree 0",
    "  while Q is not empty",
    "    u ← DEQUEUE(Q); append u to order",
    "    for each edge (u, v)",
    "      remove the edge; in-degree[v] ← in-degree[v] − 1",
    "      if in-degree[v] = 0: ENQUEUE(Q, v)",
    "  if order has fewer than V vertices",
    "    report a cycle",
  ],
  legend: [
    ["idle", "Waiting"],
    ["frontier", "In-degree 0"],
    ["current", "Current"],
    ["done", "Ordered"],
    ["compare", "Edge being removed"],
    ["off", "Removed edge"],
    ["bad", "Blocked by a cycle"],
  ],
  fields: { graph: graphField(DAG_EXAMPLE) },
  check({ graph }) {
    if (graph.graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
    return directionIssue(
      graph,
      true,
      "Topological order means every edge points forward, so the edges need a direction.",
      ["bfs", "connected-components"],
    );
  },
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const degree = new Map<VertexId, number>(t.ids.map((id) => [id, 0]));
    for (const e of input.graph.edges) degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
    const queue: VertexId[] = [];
    const order: VertexId[] = [];
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        views: [
          t.table("In-degrees", { "In-degree": (id) => String(degree.get(id) ?? 0) }),
          t.sequence("Queue", queue, "front → back"),
          t.sequence("Order", order),
        ],
      });

    for (const id of t.ids) t.note(id, `in ${degree.get(id)}`);
    step({
      op: "Count in-degrees",
      lines: [1, 2],
      text: "The in-degree of a vertex is the number of edges that point to it: the prerequisites that must come first.",
    });
    for (const id of t.ids) {
      if (degree.get(id) !== 0) continue;
      queue.push(id);
      t.paint(id, "frontier");
    }
    step({
      op: "Fill queue",
      lines: [3],
      text:
        queue.length > 0
          ? `${formatList(t.names(queue))} ${queue.length === 1 ? "has" : "have"} no prerequisites and can go first.`
          : "Every vertex has a prerequisite, so nothing can go first.",
    });

    for (let u = queue.shift(); u !== undefined; u = queue.shift()) {
      order.push(u);
      t.paint(u, "current");
      t.note(u, `#${order.length}`);
      step({
        op: "Take vertex",
        lines: [4, 5],
        text: `${t.name(u)} takes position ${order.length} in the order.`,
        vars: { u: t.name(u) },
      });
      for (const { vertex: v, edge } of t.neighbors(u)) {
        const left = (degree.get(v) ?? 0) - 1;
        degree.set(v, left);
        t.note(v, `in ${left}`);
        if (left === 0) {
          queue.push(v);
          t.paint(v, "frontier");
        }
        step({
          op: "Remove edge",
          lines: left === 0 ? [6, 7, 8] : [6, 7],
          text: `Removing ${t.name(u)} → ${t.name(v)} leaves ${t.name(v)} with in-degree ${left}.${left === 0 ? " All its prerequisites are placed, so it joins the queue." : ""}`,
          vars: { u: t.name(u), v: t.name(v) },
          active: edge,
        });
        t.paintEdge(edge, "off");
      }
      t.paint(u, "done");
    }

    const blocked = t.ids.filter((id) => !order.includes(id));
    if (blocked.length === 0) {
      step({
        op: "Finished",
        lines: [9],
        text: "Every vertex is placed after all of its prerequisites.",
        result: `Order: ${t.names(order).join(" → ")}`,
      });
      return { order, cycle: null };
    }
    // Every blocked vertex still has a blocked predecessor, so walking backwards must repeat.
    const walk: VertexId[] = [];
    for (let at = blocked[0]; at !== undefined && !walk.includes(at);) {
      walk.push(at);
      const here = at;
      at = input.graph.edges.find((e) => e.target === here && blocked.includes(e.source))?.source;
      if (at !== undefined && walk.includes(at)) walk.splice(0, walk.indexOf(at));
      if (at === walk[0]) break;
    }
    const cycle = walk.reverse();
    for (const id of blocked) t.paint(id, "bad");
    cycle.forEach((id, i) => {
      const link = t.neighbors(id).find((n) => n.vertex === cycle[(i + 1) % cycle.length]);
      if (link) t.paintEdge(link.edge, "bad");
    });
    step({
      op: "Finished",
      lines: [9, 10],
      text: `Only ${order.length} of ${t.ids.length} vertices were placed. ${formatList(t.names(blocked))} still ${blocked.length === 1 ? "waits" : "wait"} for a prerequisite, so the graph has a cycle and no complete order exists.`,
      result: `No topological order: cycle ${t.names([...cycle, cycle[0] ?? ""]).join(" → ")}`,
    });
    return { order, cycle };
  },
});
