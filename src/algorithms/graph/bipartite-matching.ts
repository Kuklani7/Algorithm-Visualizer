import {
  directionIssue,
  EMPTY_GRAPH_ISSUE,
  GraphTrace,
  graphField,
} from "@/algorithms/shared/graph-trace";
import { MATCHING_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { Graph, VertexId } from "@/types/graph";
import { buildAdjacencyList, sortedVertices } from "@/utils/graph";

/** Assigns every vertex to the left (true) or right side, or returns null for odd cycles. */
export function sidesOf(graph: Graph): Map<VertexId, boolean> | null {
  const adjacency = buildAdjacencyList(graph);
  const side = new Map<VertexId, boolean>();
  for (const { id } of sortedVertices(graph)) {
    if (side.has(id)) continue;
    side.set(id, true);
    const queue = [id];
    for (const u of queue)
      for (const { vertex: v } of adjacency.get(u) ?? []) {
        if (!side.has(v)) {
          side.set(v, !side.get(u));
          queue.push(v);
        } else if (side.get(v) === side.get(u)) return null;
      }
  }
  return side;
}

export const bipartiteMatching = defineAlgorithm({
  pseudocode: [
    "BIPARTITE-MATCHING(G)",
    "  split the vertices into sides L and R",
    "  match[v] ← none for every v",
    "  for each u in L",
    "    clear all visited marks; AUGMENT(u)",
    "AUGMENT(u)",
    "  for each neighbor v of u that is not visited",
    "    mark v as visited",
    "    if v is free, or AUGMENT(match[v]) succeeds",
    "      match u with v; return success",
    "  return failure",
  ],
  legend: [
    ["g0", "Left side"],
    ["g1", "Right side"],
    ["current", "Looking for a partner"],
    ["compare", "Edge being tried"],
    ["done", "Matched"],
    ["bad", "No partner possible"],
  ],
  facts: [
    [
      "Augmenting path",
      "A path between two free vertices that alternates between unmatched and matched edges. Flipping it matches one more pair.",
    ],
  ],
  fields: { graph: graphField(MATCHING_EXAMPLE) },
  check({ graph: input }) {
    if (input.graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
    const direction = directionIssue(
      input,
      false,
      "A matching pairs up vertices, so its edges have no direction.",
      ["edmonds-karp"],
    );
    if (direction) return direction;
    return sidesOf(input.graph)
      ? null
      : {
          message:
            "This graph is not bipartite: it has a cycle of odd length, so it cannot be split into two sides.",
          suggestions: ["bipartite-check"],
        };
  },
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const sides = sidesOf(input.graph) ?? new Map<VertexId, boolean>();
    const left = t.ids.filter((id) => sides.get(id));
    const match = new Map<VertexId, VertexId>();
    // While partners move, two right vertices can name the same partner. The left side decides.
    const isMatched = (a: VertexId, b: VertexId) =>
      match.get(sides.get(a) ? a : b) === (sides.get(a) ? b : a);
    let visited = new Set<VertexId>();
    const hopeless = new Set<VertexId>();
    const active: VertexId[] = [];

    const step = (details: Parameters<GraphTrace["step"]>[0]) => {
      for (const id of t.ids)
        t.paint(
          id,
          active.includes(id)
            ? "current"
            : match.has(id)
              ? "done"
              : hopeless.has(id)
                ? "bad"
                : sides.get(id)
                  ? "g0"
                  : "g1",
        );
      for (const e of input.graph.edges)
        t.paintEdge(e.id, isMatched(e.source, e.target) ? "done" : "idle");
      t.step({
        ...details,
        counters: { "pairs matched": left.filter((id) => match.has(id)).length },
        views: [
          t.table("Partners", {
            Partner: (id) => t.name(match.get(id)),
            Visited: (id) => (sides.get(id) ? "" : visited.has(id) ? "yes" : "no"),
          }),
          t.sequence("Call stack", active, "first → current"),
        ],
      });
    };

    step({
      op: "Split sides",
      lines: [1, 2, 3],
      text: `${t.names(left).join(", ")} form the left side. Every edge leads to the right side.`,
    });
    const augment = (u: VertexId): boolean => {
      active.push(u);
      for (const { vertex: v, edge } of t.neighbors(u)) {
        if (visited.has(v)) continue;
        visited.add(v);
        const partner = match.get(v);
        step({
          op: partner ? "Ask partner to move" : "Free partner",
          lines: [7, 8, 9],
          text: partner
            ? `${t.name(v)} is matched with ${t.name(partner)}. Can ${t.name(partner)} find someone else?`
            : `${t.name(v)} is free, so ${t.name(u)} can take it.`,
          vars: { u: t.name(u), v: t.name(v) },
          active: edge,
        });
        if (partner && !augment(partner)) continue;
        active.pop();
        match.set(u, v);
        match.set(v, u);
        step({
          op: "Match",
          lines: [9, 10],
          text: `${t.name(u)} is now matched with ${t.name(v)}.`,
          vars: { u: t.name(u), v: t.name(v) },
        });
        return true;
      }
      step({
        op: "No way out",
        lines: [11],
        text: `${t.name(u)} has no neighbor left to try in this round.`,
        vars: { u: t.name(u) },
      });
      active.pop();
      return false;
    };
    for (const u of left) {
      visited = new Set();
      step({
        op: "Next vertex",
        lines: [4, 5],
        text: `${t.name(u)} looks for a partner. The visited marks are cleared.`,
        vars: { u: t.name(u) },
      });
      if (!augment(u)) hopeless.add(u);
    }
    const pairs = left.flatMap((u) => {
      const v = match.get(u);
      return v ? [[u, v] as const] : [];
    });
    const unmatched = left.filter((u) => !match.has(u));
    step({
      op: "Finished",
      lines: [4],
      text:
        unmatched.length > 0
          ? `No augmenting path exists for ${t.names(unmatched).join(", ")}, so the matching is as large as possible.`
          : "Every vertex on the left side has a partner, so the matching is as large as possible.",
      result: `${pairs.length} ${pairs.length === 1 ? "pair" : "pairs"}${pairs.length > 0 ? `: ${pairs.map(([u, v]) => `${t.name(u)}–${t.name(v)}`).join(", ")}` : ""}`,
    });
    return { pairs };
  },
});
