import { formatDistance, GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { ZERO_ONE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { concludePaths, distanceTable, SHORTEST_PATH_LEGEND } from "./shortest-paths";
import { sourceIssue } from "./traversal";

export const zeroOneBfs = defineAlgorithm({
  pseudocode: [
    "ZERO-ONE-BFS(G, s)",
    "  dist[v] ← ∞ for every v; dist[s] ← 0",
    "  D ← deque containing s",
    "  while D is not empty",
    "    u ← POP-FRONT(D); skip if u is final",
    "    mark u final",
    "    for each edge (u, v) with weight w",
    "      if dist[u] + w < dist[v]",
    "        dist[v] ← dist[u] + w; prev[v] ← u",
    "        if w = 0: PUSH-FRONT(D, v)",
    "        else: PUSH-BACK(D, v)",
  ],
  legend: SHORTEST_PATH_LEGEND,
  facts: [
    [
      "Why only 0 and 1",
      "The deque always holds at most two distances, d then d + 1. A weight of 0 stays at d (front) and 1 goes to d + 1 (back). A weight of 2 would belong behind entries that do not exist yet.",
    ],
  ],
  fields: {
    graph: graphField(ZERO_ONE_EXAMPLE, { weighted: true, needsSource: true, needsTarget: true }),
  },
  check({ graph }) {
    const issue = sourceIssue(graph);
    if (issue) return issue;
    const edge = graph.graph.edges.find((e) => e.weight !== 0 && e.weight !== 1);
    if (!edge) return null;
    return {
      message: `0-1 BFS needs every weight to be 0 or 1, but this graph has an edge of weight ${edge.weight}. Its deque can only keep vertices in order for those two weights.`,
      suggestions: edge.weight < 0 ? ["bellman-ford"] : ["dijkstra"],
      fixes: [
        {
          label: "Turn nonzero weights into 1",
          patch: {
            graph: {
              ...graph,
              graph: {
                ...graph.graph,
                edges: graph.graph.edges.map((e) => ({ ...e, weight: e.weight === 0 ? 0 : 1 })),
              },
            },
          },
        },
      ],
    };
  },
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const t = new GraphTrace(input, recorder);
    const dist = new Map<VertexId, number>(t.ids.map((id) => [id, Infinity]));
    const previous = new Map<VertexId, VertexId>();
    const treeEdge = new Map<VertexId, string>();
    const final = new Set<VertexId>();
    const deque: VertexId[] = [source];
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        views: [
          t.sequence("Deque", deque, "front → back"),
          distanceTable(t, { dist, previous }, (id) =>
            final.has(id) ? "Final" : dist.get(id) === Infinity ? "Unknown" : "Tentative",
          ),
        ],
      });

    dist.set(source, 0);
    t.note(source, "0");
    t.paint(source, "frontier");
    step({
      op: "Initialize",
      lines: [1, 2, 3],
      text: `The deque starts with ${t.name(source)} at distance 0.`,
    });
    for (let u = deque.shift(); u !== undefined; u = deque.shift()) {
      const d = dist.get(u) ?? 0;
      if (final.has(u)) {
        step({
          op: "Skip",
          lines: [5],
          text: `${t.name(u)} is already final, so this older entry is ignored.`,
        });
        continue;
      }
      final.add(u);
      t.paint(u, "current");
      step({
        op: "Pop front",
        lines: [5, 6],
        text: `${t.name(u)} comes off the front. Its distance ${d} is final.`,
        vars: { u: t.name(u) },
      });
      for (const { vertex: v, edge, weight: w } of t.neighbors(u)) {
        const old = dist.get(v) ?? Infinity;
        if (final.has(v)) continue;
        const improves = d + w < old;
        const formula = `${d} + ${w} = ${d + w} ${improves ? "<" : "≥"} ${formatDistance(old)}`;
        const vars = { u: t.name(u), v: t.name(v), w };
        if (!improves) {
          step({
            op: "No improvement",
            lines: [7, 8],
            text: `${t.name(v)} stays at distance ${old}.`,
            formula,
            vars,
            active: edge,
          });
          continue;
        }
        dist.set(v, d + w);
        previous.set(v, u);
        const replaced = treeEdge.get(v);
        if (replaced) t.paintEdge(replaced, "idle");
        treeEdge.set(v, edge);
        t.paint(v, "frontier");
        t.note(v, String(d + w));
        if (w === 0) deque.unshift(v);
        else deque.push(v);
        step({
          op: w === 0 ? "Push front" : "Push back",
          lines: w === 0 ? [8, 9, 10] : [8, 9, 11],
          text:
            w === 0
              ? `The edge costs nothing, so ${t.name(v)} is as close as ${t.name(u)} and goes to the front.`
              : `The edge costs 1, so ${t.name(v)} is one step farther and goes to the back.`,
          formula,
          vars,
          active: edge,
        });
        t.paintEdge(edge, "done");
      }
      t.paint(u, "done");
    }
    const { path, ...end } = concludePaths(t, input, { dist, previous });
    step({ op: "Finished", lines: [4], ...end });
    return { dist, previous, path };
  },
});
