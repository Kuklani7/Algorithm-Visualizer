import { directionIssue, EMPTY_GRAPH_ISSUE } from "@/algorithms/shared/graph-trace";
import type { Issue } from "@/types/algorithm";
import type { GraphInput } from "@/types/graph";
import type { Tone } from "@/types/view";

export const SPANNING_TREE_LEGEND: readonly (readonly [Tone, string])[] = [
  ["idle", "Not in the tree"],
  ["current", "Just added"],
  ["frontier", "Candidate edge"],
  ["compare", "Edge being considered"],
  ["done", "In the tree"],
  ["off", "Rejected edge"],
];

export function spanningTreeIssue(input: GraphInput): Issue | null {
  if (input.graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
  return directionIssue(
    input,
    false,
    "Minimum spanning trees are defined for undirected graphs, where an edge can be used in both directions. The directed version is a different problem.",
    ["dijkstra", "bellman-ford"],
  );
}

/** Names the outcome correctly: a disconnected graph only has a spanning forest. */
export function describeSpanning(components: number, total: number) {
  return components <= 1
    ? {
        text: "Every vertex is connected, so this is a minimum spanning tree.",
        result: `Minimum spanning tree, total weight ${total}`,
      }
    : {
        text: `The graph has ${components} separate components. No single tree can span them, so the result is a minimum spanning forest with one tree each.`,
        result: `Minimum spanning forest of ${components} trees, total weight ${total}`,
      };
}
