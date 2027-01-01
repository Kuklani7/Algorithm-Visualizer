import { formatDistance, GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { SHORTEST_PATH_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { Issue } from "@/types/algorithm";
import type { GraphInput, VertexId } from "@/types/graph";
import { compareLabels } from "@/utils/graph";
import { MinHeap } from "@/utils/min-heap";
import { concludePaths, distanceTable, SHORTEST_PATH_LEGEND } from "./shortest-paths";
import { sourceIssue } from "./traversal";

function negativeIssue({ graph }: GraphInput): Issue | null {
  const edge = graph.edges.find((e) => e.weight < 0);
  if (!edge) return null;
  const name = (id: VertexId) => graph.vertices.find((v) => v.id === id)?.label ?? id;
  return {
    message: `The edge ${name(edge.source)}–${name(edge.target)} has weight ${edge.weight}. Dijkstra's algorithm finalizes the closest vertex on the assumption that no later path can get cheaper, and a negative edge breaks that.`,
    suggestions: ["bellman-ford", "floyd-warshall"],
  };
}

export const dijkstra = defineAlgorithm({
  pseudocode: [
    "DIJKSTRA(G, s)",
    "  dist[v] ← ∞ for every v; dist[s] ← 0",
    "  PQ ← {(0, s)}",
    "  while PQ is not empty",
    "    (d, u) ← EXTRACT-MIN(PQ)",
    "    if u is final: skip this stale entry",
    "    mark u final",
    "    for each edge (u, v) with weight w",
    "      if dist[u] + w < dist[v]",
    "        dist[v] ← dist[u] + w; prev[v] ← u",
    "        INSERT(PQ, (dist[v], v))",
  ],
  legend: SHORTEST_PATH_LEGEND,
  fields: {
    graph: graphField(SHORTEST_PATH_EXAMPLE, {
      weighted: true,
      needsSource: true,
      needsTarget: true,
    }),
  },
  check: ({ graph }) => sourceIssue(graph) ?? negativeIssue(graph),
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const t = new GraphTrace(input, recorder);
    const dist = new Map<VertexId, number>(t.ids.map((id) => [id, Infinity]));
    const previous = new Map<VertexId, VertexId>();
    const treeEdge = new Map<VertexId, string>();
    const final = new Set<VertexId>();
    const queue = new MinHeap<{ d: number; id: VertexId }>(
      (a, b) => a.d - b.d || compareLabels(t.name(a.id), t.name(b.id)),
    );
    const counters = { relaxations: 0, updates: 0 };

    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        counters: { ...counters },
        views: [
          distanceTable(t, { dist, previous }, (id) =>
            final.has(id) ? "Final" : dist.get(id) === Infinity ? "Unknown" : "Tentative",
          ),
          {
            kind: "sequence",
            title: "Priority queue",
            hint: "smallest first",
            items: queue.toSorted().map(({ d, id }, i) => ({
              id: `${id}-${d}-${i}`,
              label: `${t.name(id)}: ${d}`,
              tone: final.has(id) ? "off" : "frontier",
            })),
          },
        ],
      });
    const setDistance = (id: VertexId, d: number) => {
      dist.set(id, d);
      t.note(id, String(d));
      queue.push({ d, id });
    };

    setDistance(source, 0);
    t.paint(source, "frontier");
    step({
      op: "Initialize",
      lines: [1, 2, 3],
      text: `The distance to ${t.name(source)} is 0 and every other distance starts at infinity.`,
    });

    for (let entry = queue.pop(); entry; entry = queue.pop()) {
      const { d, id: u } = entry;
      const name = t.name(u);
      if (final.has(u)) {
        step({
          op: "Skip stale entry",
          lines: [5, 6],
          text: `The entry ${name}: ${d} is out of date. ${name} is already final at distance ${dist.get(u)}.`,
          vars: { u: name, d },
        });
        continue;
      }
      final.add(u);
      t.paint(u, "current");
      step({
        op: "Extract minimum",
        lines: [5, 6, 7],
        text: `${name} has the smallest tentative distance, ${d}. No path through a farther vertex could be shorter, so it is final.`,
        vars: { u: name, d },
      });

      for (const { vertex: v, edge, weight: w } of t.neighbors(u)) {
        if (final.has(v)) continue;
        const old = dist.get(v) ?? Infinity;
        const candidate = d + w;
        const improves = candidate < old;
        counters.relaxations++;
        const formula = `${d} + ${w} = ${candidate} ${improves ? "<" : "≥"} ${formatDistance(old)}`;
        const vars = { u: name, v: t.name(v), w };
        if (improves) {
          counters.updates++;
          const replaced = treeEdge.get(v);
          if (replaced) t.paintEdge(replaced, "idle");
          treeEdge.set(v, edge);
          previous.set(v, u);
          t.paint(v, "frontier");
          setDistance(v, candidate);
          step({
            op: "Update distance",
            lines: [8, 9, 10, 11],
            text: `Going through ${name} improves the distance to ${t.name(v)} from ${formatDistance(old)} to ${candidate}.`,
            formula,
            vars,
            active: edge,
          });
          t.paintEdge(edge, "done");
        } else {
          step({
            op: "No improvement",
            lines: [8, 9],
            text: `Going through ${name} does not improve the distance to ${t.name(v)}, which stays ${old}.`,
            formula,
            vars,
            active: edge,
          });
        }
      }
      t.paint(u, "done");
    }

    const { path, ...end } = concludePaths(t, input, { dist, previous });
    step({ op: "Finished", lines: [4], ...end });
    return { dist, previous, path };
  },
});
