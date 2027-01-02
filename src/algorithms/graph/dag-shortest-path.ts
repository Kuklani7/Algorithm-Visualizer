import {
  directionIssue,
  formatDistance,
  GraphTrace,
  graphField,
} from "@/algorithms/shared/graph-trace";
import { DAG_PATH_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { Graph, VertexId } from "@/types/graph";
import { buildAdjacencyList, sortedVertices } from "@/utils/graph";
import { concludePaths, distanceTable, SHORTEST_PATH_LEGEND } from "./shortest-paths";
import { sourceIssue } from "./traversal";

/** Kahn's algorithm. Shorter than V when the graph has a cycle. */
export function topologicalOrder(graph: Graph): VertexId[] {
  const adjacency = buildAdjacencyList(graph);
  const degree = new Map(graph.vertices.map((v) => [v.id, 0]));
  for (const e of graph.edges) degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  const order = sortedVertices(graph)
    .map((v) => v.id)
    .filter((id) => degree.get(id) === 0);
  for (const u of order)
    for (const { vertex: v } of adjacency.get(u) ?? []) {
      const left = (degree.get(v) ?? 0) - 1;
      degree.set(v, left);
      if (left === 0) order.push(v);
    }
  return order;
}

export const dagShortestPath = defineAlgorithm({
  pseudocode: [
    "DAG-SHORTEST-PATHS(G, s)",
    "  order ← TOPOLOGICAL-SORT(G)",
    "  dist[v] ← ∞ for every v; dist[s] ← 0",
    "  for each vertex u in order",
    "    if dist[u] = ∞: skip u",
    "    for each edge (u, v) with weight w",
    "      if dist[u] + w < dist[v]",
    "        dist[v] ← dist[u] + w; prev[v] ← u",
  ],
  legend: SHORTEST_PATH_LEGEND,
  facts: [
    [
      "Why one pass is enough",
      "Every edge into u starts at a vertex that comes before u, so dist[u] is final when u is reached.",
    ],
  ],
  fields: {
    graph: graphField(DAG_PATH_EXAMPLE, { weighted: true, needsSource: true, needsTarget: true }),
  },
  check({ graph: input }) {
    const missing = sourceIssue(input);
    if (missing) return missing;
    const direction = directionIssue(
      input,
      true,
      "This algorithm follows a topological order, so the edges need a direction.",
      ["dijkstra", "bellman-ford"],
    );
    if (direction) return direction;
    if (topologicalOrder(input.graph).length < input.graph.vertices.length)
      return {
        message: "The graph has a directed cycle, so it has no topological order.",
        suggestions: ["bellman-ford", "dijkstra", "cycle-detection"],
      };
    return null;
  },
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const source = input.source ?? "";
    const order = topologicalOrder(input.graph);
    const dist = new Map<VertexId, number>([[source, 0]]);
    const previous = new Map<VertexId, VertexId>();
    const finished = new Set<VertexId>();
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        views: [
          distanceTable(t, { dist, previous }, (id) =>
            finished.has(id) ? "final" : dist.has(id) ? "tentative" : "–",
          ),
          t.sequence("Topological order", order),
        ],
      });
    step({
      op: "Order vertices",
      lines: [1, 2],
      text: "In this order every edge points from left to right, so a vertex comes after everything that can lead to it.",
    });
    t.paint(source, "frontier");
    t.note(source, "0");
    step({
      op: "Initialize",
      lines: [3],
      text: `The distance of ${t.name(source)} is 0. All others start at infinity.`,
    });
    for (const u of order) {
      const from = dist.get(u);
      if (from === undefined) {
        finished.add(u);
        step({
          op: "Skip",
          lines: [4, 5],
          text: `${t.name(u)} cannot be reached from ${t.name(source)}, so its edges cannot help.`,
          vars: { u: t.name(u), "dist[u]": "∞" },
        });
        continue;
      }
      finished.add(u);
      t.paint(u, "current");
      step({
        op: "Take vertex",
        lines: [4],
        text: `All edges into ${t.name(u)} were handled, so its distance ${from} is final.`,
        vars: { u: t.name(u), "dist[u]": from },
      });
      for (const { vertex: v, edge, weight } of t.neighbors(u)) {
        const before = dist.get(v);
        const candidate = from + weight;
        const isBetter = candidate < (before ?? Infinity);
        if (isBetter) {
          const old = previous.get(v);
          const stale = old && t.neighbors(old).find((n) => n.vertex === v);
          if (stale) t.paintEdge(stale.edge, "idle");
          dist.set(v, candidate);
          previous.set(v, u);
          t.paint(v, "frontier");
          t.note(v, String(candidate));
          t.paintEdge(edge, "done");
        }
        step({
          op: isBetter ? "Relax" : "No improvement",
          lines: isBetter ? [6, 7, 8] : [6, 7],
          text: isBetter
            ? `Going through ${t.name(u)} improves ${t.name(v)} from ${formatDistance(before)} to ${candidate}.`
            : `Going through ${t.name(u)} would cost ${candidate}, which is not less than ${before}.`,
          formula: `${from} + ${weight} = ${candidate} ${isBetter ? "<" : "≥"} ${formatDistance(before)}`,
          vars: { u: t.name(u), v: t.name(v), w: weight },
          active: edge,
        });
      }
      t.paint(u, "done");
    }
    const { text, result, path } = concludePaths(t, input, { dist, previous });
    step({ op: "Finished", lines: [4], text, result });
    return { dist, path };
  },
});
