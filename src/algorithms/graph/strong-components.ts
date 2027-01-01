import {
  directionIssue,
  EMPTY_GRAPH_ISSUE,
  type GraphTrace,
} from "@/algorithms/shared/graph-trace";
import type { Issue } from "@/types/algorithm";
import type { GraphInput, VertexId } from "@/types/graph";
import { groupTone, type BucketsView, type Tone } from "@/types/view";

export const STRONG_LEGEND: readonly (readonly [Tone, string])[] = [
  ["idle", "Unvisited"],
  ["frontier", "Active"],
  ["current", "Current"],
  ["done", "Finished, tree edge"],
  ["compare", "Active edge"],
  ["g0", "Component 1"],
  ["g1", "Component 2, and so on"],
];

export function strongIssue(input: GraphInput): Issue | null {
  if (input.graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
  return directionIssue(
    input,
    true,
    "Strong connectivity asks for a path in both directions. In an undirected graph that is the same as ordinary connectivity.",
    ["connected-components"],
  );
}

export function componentsView(
  t: GraphTrace,
  components: readonly (readonly VertexId[])[],
): BucketsView {
  return {
    kind: "buckets",
    title: "Strongly connected components",
    buckets: components.map((ids, i) => ({
      label: String(i + 1),
      tone: groupTone(i),
      items: t
        .names(ids)
        .sort()
        .map((label) => ({ label })),
    })),
  };
}

export function describeComponents(
  t: GraphTrace,
  components: readonly (readonly VertexId[])[],
): string {
  return `${components.length} strongly connected ${components.length === 1 ? "component" : "components"}: ${components.map((ids) => `{${t.names(ids).sort().join(", ")}}`).join(" ")}`;
}
