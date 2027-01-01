import { formatDistance, tracePath, type GraphTrace } from "@/algorithms/shared/graph-trace";
import type { GraphInput, VertexId } from "@/types/graph";
import type { TableView, Tone } from "@/types/view";
import { formatList } from "@/utils/format";

export const SHORTEST_PATH_LEGEND: readonly (readonly [Tone, string])[] = [
  ["idle", "Not reached"],
  ["frontier", "Tentative distance"],
  ["current", "Current"],
  ["done", "Final, tree edge"],
  ["compare", "Edge being relaxed"],
  ["path", "Shortest path"],
  ["off", "Unreachable"],
];

export interface Distances {
  readonly dist: Map<VertexId, number>;
  readonly previous: Map<VertexId, VertexId>;
}

export function distanceTable(
  t: GraphTrace,
  { dist, previous }: Distances,
  status: (id: VertexId) => string,
): TableView {
  return t.table("Distances", {
    Distance: (id) => formatDistance(dist.get(id)),
    Previous: (id) => t.name(previous.get(id)),
    Status: status,
  });
}

/** Paints unreachable vertices and the path to the target, and describes the outcome. */
export function concludePaths(
  t: GraphTrace,
  { source, target }: GraphInput,
  { dist, previous }: Distances,
) {
  const from = source ?? "";
  const unreachable = t.ids.filter((id) => (dist.get(id) ?? Infinity) === Infinity);
  for (const id of unreachable) t.paint(id, "off");
  const note =
    unreachable.length > 0 ? ` No path leads to ${formatList(t.names(unreachable))}.` : "";

  const cost = target ? (dist.get(target) ?? Infinity) : Infinity;
  const path = target && Number.isFinite(cost) ? tracePath(previous, from, target) : null;
  if (!target)
    return {
      path: null,
      text: `Shortest distances from ${t.name(from)} are complete.${note}`,
      result: "All shortest distances found",
    };
  if (!path)
    return {
      path: null,
      text: `The destination ${t.name(target)} has no shortest path from ${t.name(from)}.${note}`,
      result: `No shortest path to ${t.name(target)}`,
    };
  const shown = t.showPath(path);
  return {
    path,
    text: `Following the previous links back from ${t.name(target)} gives the shortest path.${note}`,
    result: `${shown}, total cost ${cost}`,
  };
}
