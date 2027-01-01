import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { TRAVERSAL_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { finishTraversal, sourceIssue, TRAVERSAL_LEGEND } from "./traversal";

export const dfs = defineAlgorithm({
  pseudocode: [
    "DFS(G, s)",
    "  mark every vertex undiscovered",
    "  VISIT(s)",
    "",
    "VISIT(u)",
    "  mark u discovered; append u to order",
    "  for each neighbor v of u, A to Z",
    "    if v is not discovered",
    "      parent[v] ← u",
    "      VISIT(v)",
    "  mark u completed",
    "  return to caller",
  ],
  legend: TRAVERSAL_LEGEND,
  fields: { graph: graphField(TRAVERSAL_EXAMPLE, { needsSource: true }) },
  check: ({ graph }) => sourceIssue(graph),
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const t = new GraphTrace(input, recorder);
    const stack: VertexId[] = [];
    const order: VertexId[] = [];
    const visited = new Set<VertexId>();

    const step = (details: Parameters<GraphTrace["step"]>[0], u?: VertexId, v?: VertexId) =>
      t.step({
        ...details,
        ...(u && { vars: { u: t.name(u), v: t.name(v), depth: stack.length } }),
        views: [
          {
            ...t.sequence("Call stack", stack, "bottom → top"),
            items: stack.map((id) => ({ id, label: `VISIT(${t.name(id)})` })),
          },
          t.sequence("Traversal order", order),
          t.sequence("Visited vertices", visited),
        ],
      });

    // Recursion mirrors the pseudocode exactly; graph size is bounded, so depth is too.
    const visit = (u: VertexId, parent: VertexId | null) => {
      const name = t.name(u);
      stack.push(u);
      visited.add(u);
      order.push(u);
      t.note(u, `#${order.length}`);
      if (parent) t.paint(parent, "frontier");
      t.paint(u, "current");
      step(
        {
          op: "Visit",
          lines: [5, 6],
          text: `VISIT(${name}) begins. Vertex ${name} is marked as discovered and its call is pushed onto the stack.`,
        },
        u,
      );

      for (const { vertex: v, edge } of t.neighbors(u)) {
        const next = t.name(v);
        step(
          {
            op: "Examine edge",
            lines: [7],
            text: `Examining the edge from ${name} to ${next}.`,
            active: edge,
          },
          u,
          v,
        );
        if (visited.has(v)) {
          const text =
            v === parent
              ? `Vertex ${next} is the vertex we came from and is already discovered, so it is skipped.`
              : `Vertex ${next} has already been discovered, so it is skipped.`;
          step({ op: "Skip", lines: [8], text, active: edge }, u, v);
          continue;
        }
        t.paintEdge(edge, "done");
        step(
          {
            op: "Recurse",
            lines: [8, 9, 10],
            text: `Vertex ${next} has not been discovered. ${name} pauses here while the search goes deeper into ${next}.`,
          },
          u,
          v,
        );
        visit(v, u);
        t.paint(u, "current");
        step(
          {
            op: "Backtrack",
            lines: [12, 7],
            text: `VISIT(${next}) returned. Backtracking to ${name}, which continues with its next neighbor.`,
            active: edge,
          },
          u,
        );
      }
      t.paint(u, "done");
      step(
        {
          op: "Complete",
          lines: [11],
          text: `Vertex ${name} has no undiscovered neighbors left, so it is complete.`,
        },
        u,
      );
      stack.pop();
    };

    step({
      op: "Initialize",
      lines: [1, 2, 3],
      text: `Every vertex starts undiscovered. The search begins by calling VISIT(${t.name(source)}).`,
    });
    visit(source, null);
    const text = finishTraversal(t, source, visited);
    step({ op: "Finished", lines: [3], text, result: `Order: ${t.names(order).join(" → ")}` });
    return { order };
  },
});
