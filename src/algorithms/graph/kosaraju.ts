import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { STRONG_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { groupTone } from "@/types/view";
import { buildAdjacencyList } from "@/utils/graph";
import {
  componentsView,
  describeComponents,
  STRONG_LEGEND,
  strongIssue,
} from "./strong-components";

export const kosaraju = defineAlgorithm({
  pseudocode: [
    "KOSARAJU(G)",
    "  for each unvisited vertex s: VISIT(s)",
    "  reverse every edge of G",
    "  for each vertex s, last finished first",
    "    if s has no component",
    "      start a new component; COLLECT(s)",
    "",
    "VISIT(u)",
    "  mark u; VISIT each unvisited neighbor",
    "  append u to the finishing order",
    "",
    "COLLECT(u)",
    "  add u to the component",
    "  COLLECT each unassigned neighbor in the reversed graph",
  ],
  legend: STRONG_LEGEND,
  fields: { graph: graphField(STRONG_EXAMPLE) },
  check: ({ graph }) => strongIssue(graph),
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const reverse = buildAdjacencyList(input.graph, true);
    const visited = new Set<VertexId>();
    const finished: VertexId[] = [];
    const components: VertexId[][] = [];
    const assigned = new Set<VertexId>();
    const stack: VertexId[] = [];
    let reversed = false;
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        reversed,
        views: [
          t.sequence("Call stack", stack, "bottom → top"),
          t.sequence("Finishing order", finished, "first → last"),
          componentsView(t, components),
        ],
      });

    const visit = (u: VertexId) => {
      const caller = stack[stack.length - 1];
      if (caller) t.paint(caller, "frontier");
      visited.add(u);
      stack.push(u);
      t.paint(u, "current");
      step({ op: "Visit", lines: [8, 9], text: `The first search visits ${t.name(u)}.` });
      for (const { vertex, edge } of t.neighbors(u)) {
        if (visited.has(vertex)) continue;
        t.paintEdge(edge, "done");
        visit(vertex);
        t.paint(u, "current");
      }
      stack.pop();
      finished.push(u);
      t.paint(u, "done");
      t.note(u, `#${finished.length}`);
      step({
        op: "Finish",
        lines: [10],
        text: `Everything reachable from ${t.name(u)} is explored, so it finishes at position ${finished.length}.`,
      });
    };

    step({
      op: "Initialize",
      lines: [1, 2],
      text: "The first depth-first search only records the order in which vertices finish.",
    });
    for (const s of t.ids) if (!visited.has(s)) visit(s);

    reversed = true;
    for (const id of t.ids) t.paint(id, "idle");
    for (const e of input.graph.edges) t.paintEdge(e.id, "idle");
    step({
      op: "Reverse edges",
      lines: [3],
      text: "Every edge now points the other way. Cycles stay cycles, so the strongly connected components are unchanged, but the ways out of each one are closed.",
    });

    const collect = (u: VertexId, members: VertexId[]) => {
      const tone = groupTone(components.length - 1);
      assigned.add(u);
      members.push(u);
      stack.push(u);
      t.paint(u, tone);
      step({
        op: "Collect",
        lines: [12, 13],
        text: `${t.name(u)} joins component ${components.length}.`,
      });
      for (const { vertex, edge } of reverse.get(u) ?? []) {
        if (assigned.has(vertex)) {
          if (members.includes(vertex)) t.paintEdge(edge, tone);
          continue;
        }
        t.paintEdge(edge, tone);
        collect(vertex, members);
      }
      stack.pop();
    };
    for (const s of [...finished].reverse()) {
      if (assigned.has(s)) continue;
      const members: VertexId[] = [];
      components.push(members);
      step({
        op: "New component",
        lines: [4, 5, 6],
        text: `${t.name(s)} finished last among the unassigned vertices. In the reversed graph it can only reach its own component.`,
      });
      collect(s, members);
    }
    step({
      op: "Finished",
      lines: [4],
      text: "Within a component, every vertex can reach every other.",
      result: describeComponents(t, components),
    });
    return { components };
  },
});
