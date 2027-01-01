import { EMPTY_GRAPH_ISSUE, type GraphTrace } from "@/algorithms/shared/graph-trace";
import type { Issue } from "@/types/algorithm";
import type { GraphInput, VertexId } from "@/types/graph";
import type { Tone } from "@/types/view";
import { formatList } from "@/utils/format";

export const TRAVERSAL_LEGEND: readonly (readonly [Tone, string])[] = [
  ["idle", "Unvisited"],
  ["frontier", "Discovered"],
  ["current", "Current"],
  ["done", "Completed, tree edge"],
  ["compare", "Active edge"],
  ["off", "Unreachable"],
];

export function sourceIssue({ graph, source }: GraphInput): Issue | null {
  if (graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
  return graph.vertices.some((v) => v.id === source) ? null : { message: "Choose a start vertex." };
}

export function endpointsIssue(input: GraphInput): Issue | null {
  const issue = sourceIssue(input);
  if (issue) return issue;
  return input.graph.vertices.some((v) => v.id === input.target)
    ? null
    : { message: "Choose a destination: pick the target tool on the canvas, then click a vertex." };
}

/** Marks undiscovered vertices as unreachable and returns the closing explanation. */
export function finishTraversal(
  t: GraphTrace,
  source: VertexId,
  visited: { has(id: VertexId): boolean },
): string {
  const unreachable = t.ids.filter((id) => !visited.has(id));
  for (const id of unreachable) t.paint(id, "off");
  const base = "All reachable vertices have been processed.";
  if (unreachable.length === 0) return base;
  return `${base} No path from ${t.name(source)} leads to ${formatList(t.names(unreachable))}, so ${unreachable.length === 1 ? "it was" : "they were"} never visited.`;
}
