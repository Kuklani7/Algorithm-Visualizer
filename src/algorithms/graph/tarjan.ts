import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { STRONG_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { groupTone } from "@/types/view";
import {
  componentsView,
  describeComponents,
  STRONG_LEGEND,
  strongIssue,
} from "./strong-components";

export const tarjan = defineAlgorithm({
  pseudocode: [
    "TARJAN(G)",
    "  for each vertex s without an index: VISIT(s)",
    "",
    "VISIT(u)",
    "  index[u] ← low[u] ← next index",
    "  push u onto the stack",
    "  for each edge (u, v)",
    "    if v has no index",
    "      VISIT(v); low[u] ← min(low[u], low[v])",
    "    else if v is on the stack",
    "      low[u] ← min(low[u], index[v])",
    "  if low[u] = index[u]",
    "    pop down to u: one component",
  ],
  legend: STRONG_LEGEND,
  facts: [
    [
      "Low-link",
      "low[u] is the smallest index known to be reachable from u's subtree while staying on the stack.",
    ],
  ],
  fields: { graph: graphField(STRONG_EXAMPLE) },
  check: ({ graph }) => strongIssue(graph),
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const index = new Map<VertexId, number>();
    const low = new Map<VertexId, number>();
    const stack: VertexId[] = [];
    const components: VertexId[][] = [];
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        views: [
          t.table("Indices", {
            Index: (id) => index.get(id)?.toString() ?? null,
            "Low-link": (id) => low.get(id)?.toString() ?? null,
            "On stack": (id) => (stack.includes(id) ? "Yes" : "No"),
          }),
          t.sequence("Stack", stack, "bottom → top"),
          componentsView(t, components),
        ],
      });
    const annotate = (u: VertexId) => t.note(u, `${index.get(u)}/${low.get(u)}`);
    const lower = (u: VertexId, value: number) => {
      low.set(u, Math.min(low.get(u) ?? value, value));
      annotate(u);
    };

    const visit = (u: VertexId) => {
      const own = index.size;
      index.set(u, own);
      low.set(u, own);
      stack.push(u);
      annotate(u);
      t.paint(u, "current");
      step({
        op: "Visit",
        lines: [4, 5, 6],
        text: `${t.name(u)} gets index ${own}. Its low-link starts at the same value.`,
      });
      for (const { vertex: v, edge } of t.neighbors(u)) {
        const vars = { u: t.name(u), v: t.name(v) };
        if (!index.has(v)) {
          t.paintEdge(edge, "done");
          t.paint(u, "frontier");
          visit(v);
          const before = low.get(u) ?? 0;
          t.paint(u, "current");
          lower(u, low.get(v) ?? before);
          step({
            op: "Return",
            lines: [8, 9],
            text: `Back at ${t.name(u)}. Its low-link takes the better of its own value and ${t.name(v)}'s.`,
            formula: `low[${t.name(u)}] = min(${before}, ${low.get(v)}) = ${low.get(u)}`,
            vars,
            active: edge,
          });
        } else if (stack.includes(v)) {
          const before = low.get(u) ?? 0;
          lower(u, index.get(v) ?? before);
          step({
            op: "Edge to stack",
            lines: [10, 11],
            text: `${t.name(v)} is still on the stack, so ${t.name(u)} can get back to it.`,
            formula: `low[${t.name(u)}] = min(${before}, ${index.get(v)}) = ${low.get(u)}`,
            vars,
            active: edge,
          });
        } else {
          step({
            op: "Skip",
            lines: [7, 10],
            text: `${t.name(v)} already belongs to a finished component, so this edge cannot lead back.`,
            vars,
            active: edge,
          });
        }
      }
      if (low.get(u) !== index.get(u)) {
        t.paint(u, "frontier");
        return;
      }
      const members = stack.splice(stack.indexOf(u));
      components.push(members);
      const tone = groupTone(components.length - 1);
      for (const id of members) t.paint(id, tone);
      for (const e of input.graph.edges)
        if (members.includes(e.source) && members.includes(e.target)) t.paintEdge(e.id, tone);
      step({
        op: "Pop component",
        lines: [12, 13],
        text: `The low-link of ${t.name(u)} equals its index: nothing in its subtree reaches further back. Everything above ${t.name(u)} on the stack is one component.`,
      });
    };

    step({
      op: "Initialize",
      lines: [1, 2],
      text: "No vertex has an index yet. Labels under the vertices will show index/low-link.",
    });
    for (const s of t.ids) if (!index.has(s)) visit(s);
    step({
      op: "Finished",
      lines: [2],
      text: "Every vertex has been assigned to a component in a single search.",
      result: describeComponents(t, components),
    });
    return { components };
  },
});
