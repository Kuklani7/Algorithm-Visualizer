import { EMPTY_GRAPH_ISSUE, GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { CYCLE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { EdgeId, VertexId } from "@/types/graph";

export const cycleDetection = defineAlgorithm({
  pseudocode: [
    "HAS-CYCLE(G)",
    "  VISIT(s, none) for each unvisited vertex s",
    "",
    "VISIT(u, arrived)",
    "  mark u active",
    "  for each edge e = (u, v)",
    "    undirected: skip e if e = arrived",
    "    if v is unvisited: VISIT(v, e)",
    "    else if v is active",
    "      return the cycle from v to u",
    "  mark u finished",
  ],
  legend: [
    ["idle", "Unvisited"],
    ["frontier", "Active"],
    ["current", "Current"],
    ["done", "Finished, tree edge"],
    ["compare", "Active edge"],
    ["bad", "Cycle"],
  ],
  facts: [
    [
      "Directed",
      "Only an edge to an active vertex closes a cycle. An edge to a finished vertex does not.",
    ],
    [
      "Undirected",
      "Any edge to a visited vertex closes a cycle, except the edge just used to arrive.",
    ],
  ],
  fields: { graph: graphField(CYCLE_EXAMPLE) },
  check: ({ graph }) => (graph.graph.vertices.length === 0 ? EMPTY_GRAPH_ISSUE : null),
  run({ graph: input }, recorder) {
    const { directed } = input.graph;
    const t = new GraphTrace(input, recorder);
    const stack: VertexId[] = [];
    const finished = new Set<VertexId>();
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        views: [t.sequence("Active path", stack, "first → last"), t.sequence("Finished", finished)],
      });

    const visit = (u: VertexId, arrived: EdgeId | null): VertexId[] | null => {
      const before = stack[stack.length - 1];
      if (before) t.paint(before, "frontier");
      stack.push(u);
      t.paint(u, "current");
      step({
        op: "Visit",
        lines: [4, 5],
        text: `${t.name(u)} becomes active: it is on the path being explored.`,
      });
      for (const { vertex: v, edge } of t.neighbors(u)) {
        const vars = { u: t.name(u), v: t.name(v) };
        if (!directed && edge === arrived) {
          step({
            op: "Skip",
            lines: [6, 7],
            text: `This is the edge we arrived by. Going straight back is not a cycle.`,
            vars,
            active: edge,
          });
        } else if (stack.includes(v)) {
          const cycle = stack.slice(stack.indexOf(v));
          step({
            op: "Cycle found",
            lines: [6, 9],
            text: `${t.name(v)} is still active, so there is already a path from ${t.name(v)} to ${t.name(u)}. This edge closes it into a cycle.`,
            vars,
            active: edge,
          });
          cycle.forEach((id, i) => {
            t.paint(id, "bad");
            const next = cycle[(i + 1) % cycle.length];
            const link = t.neighbors(id).find((n) => n.vertex === next);
            if (link) t.paintEdge(link.edge, "bad");
          });
          return cycle;
        } else if (finished.has(v)) {
          step({
            op: "Skip",
            lines: [6, 9],
            text: `${t.name(v)} is finished. Everything reachable from it was explored without finding a cycle, so this edge is harmless.`,
            vars,
            active: edge,
          });
        } else {
          t.paintEdge(edge, "done");
          step({
            op: "Go deeper",
            lines: [6, 8],
            text: `${t.name(v)} is unvisited, so the search continues there.`,
            vars,
          });
          const cycle = visit(v, edge);
          if (cycle) return cycle;
          t.paint(u, "current");
        }
      }
      stack.pop();
      finished.add(u);
      t.paint(u, "done");
      step({
        op: "Finish",
        lines: [11],
        text: `${t.name(u)} is finished: no cycle passes through it.`,
      });
      return null;
    };

    step({
      op: "Initialize",
      lines: [1, 2],
      text: `The graph is ${directed ? "directed, so the search looks for an edge back to an active vertex" : "undirected, so the search looks for an edge to a visited vertex other than the one it came from"}.`,
    });
    for (const s of t.ids) {
      if (finished.has(s)) continue;
      const cycle = visit(s, null);
      if (cycle) {
        step({
          op: "Finished",
          lines: [10],
          text: "The active path from the repeated vertex, plus the closing edge, is the cycle.",
          result: `Cycle: ${t.names([...cycle, cycle[0] ?? ""]).join(" → ")}`,
        });
        return { cycle };
      }
    }
    step({
      op: "Finished",
      lines: [2],
      text: "Every vertex is finished and no edge ever closed a cycle.",
      result: "No cycle",
    });
    return { cycle: null };
  },
});
