import { formatDistance, GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { NEGATIVE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { formatList } from "@/utils/format";
import { concludePaths, distanceTable, SHORTEST_PATH_LEGEND } from "./shortest-paths";
import { sourceIssue } from "./traversal";

export const bellmanFord = defineAlgorithm({
  pseudocode: [
    "BELLMAN-FORD(G, s)",
    "  dist[v] ← ∞ for every v; dist[s] ← 0",
    "  repeat up to V − 1 times",
    "    for each edge (u, v) with weight w",
    "      if dist[u] + w < dist[v]",
    "        dist[v] ← dist[u] + w; prev[v] ← u",
    "    if nothing changed: stop early",
    "  for each edge (u, v) with weight w",
    "    if dist[u] + w < dist[v]",
    "      v is affected by a negative cycle",
    "  dist ← −∞ for all that affected vertices reach",
  ],
  legend: [...SHORTEST_PATH_LEGEND, ["bad", "Affected by a negative cycle"]],
  fields: {
    graph: graphField(NEGATIVE_EXAMPLE, { weighted: true, needsSource: true, needsTarget: true }),
  },
  check: ({ graph }) => sourceIssue(graph),
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const t = new GraphTrace(input, recorder);
    const dist = new Map<VertexId, number>(t.ids.map((id) => [id, Infinity]));
    const previous = new Map<VertexId, VertexId>();
    const treeEdge = new Map<VertexId, string>();
    const affected = new Set<VertexId>();
    const counters = { relaxations: 0, updates: 0 };
    // An undirected edge can be used both ways, so it counts as two directed ones.
    const arcs = t.ids.flatMap((u) =>
      t.neighbors(u).map((n) => ({ u, v: n.vertex, w: n.weight, edge: n.edge })),
    );

    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        counters: { ...counters },
        views: [
          distanceTable(t, { dist, previous }, (id) =>
            affected.has(id) ? "Undefined" : dist.get(id) === Infinity ? "Unknown" : "Reached",
          ),
        ],
      });

    dist.set(source, 0);
    t.note(source, "0");
    t.paint(source, "frontier");
    step({
      op: "Initialize",
      lines: [1, 2],
      text: `The distance to ${t.name(source)} is 0 and every other distance starts at infinity.`,
    });

    let round = 0;
    for (let changed = true; changed && round < t.ids.length - 1;) {
      changed = false;
      round++;
      step({
        op: `Round ${round}`,
        lines: [3],
        text: `Round ${round} of at most ${t.ids.length - 1}. After it, every shortest path with up to ${round} ${round === 1 ? "edge" : "edges"} is accounted for.`,
        vars: { round },
      });
      for (const { u, v, w, edge } of arcs) {
        const from = dist.get(u) ?? Infinity;
        const old = dist.get(v) ?? Infinity;
        const vars = { round, u: t.name(u), v: t.name(v), w };
        counters.relaxations++;
        if (from === Infinity) {
          step({
            op: "Skip edge",
            lines: [4],
            text: `${t.name(u)} has not been reached yet, so the edge ${t.name(u)} → ${t.name(v)} cannot help.`,
            vars,
            active: edge,
          });
          continue;
        }
        const candidate = from + w;
        const improves = candidate < old;
        const formula = `${from} + ${w < 0 ? `(${w})` : w} = ${candidate} ${improves ? "<" : "≥"} ${formatDistance(old)}`;
        if (improves) {
          changed = true;
          counters.updates++;
          dist.set(v, candidate);
          previous.set(v, u);
          const replaced = treeEdge.get(v);
          if (replaced) t.paintEdge(replaced, "idle");
          treeEdge.set(v, edge);
          t.paint(v, "frontier");
          t.note(v, String(candidate));
          step({
            op: "Relax edge",
            lines: [4, 5, 6],
            text: `The edge ${t.name(u)} → ${t.name(v)} improves ${t.name(v)} from ${formatDistance(old)} to ${candidate}.`,
            formula,
            vars,
            active: edge,
          });
          t.paintEdge(edge, "done");
        } else {
          step({
            op: "No improvement",
            lines: [4, 5],
            text: `The edge ${t.name(u)} → ${t.name(v)} does not improve ${t.name(v)}.`,
            formula,
            vars,
            active: edge,
          });
        }
      }
      if (!changed)
        step({
          op: "Stop early",
          lines: [7],
          text: `Round ${round} changed nothing, so no later round could either.`,
          vars: { round },
        });
    }

    step({
      op: "Check for negative cycles",
      lines: [8],
      text: "Every shortest path without a cycle uses at most V − 1 edges. If any edge still improves a distance, a negative cycle must be reachable.",
    });
    for (const { u, v, w, edge } of arcs) {
      const from = dist.get(u) ?? Infinity;
      if (from !== Infinity && from + w < (dist.get(v) ?? Infinity) && !affected.has(v)) {
        affected.add(v);
        t.paint(v, "bad");
        step({
          op: "Negative cycle found",
          lines: [8, 9, 10],
          text: `The edge ${t.name(u)} → ${t.name(v)} still improves ${t.name(v)}, so its distance can be lowered forever.`,
          vars: { u: t.name(u), v: t.name(v), w },
          active: edge,
        });
      }
    }
    if (affected.size > 0) {
      // A Set visits items added during iteration, so this is a full graph search.
      for (const u of affected) for (const { vertex } of t.neighbors(u)) affected.add(vertex);
      for (const id of affected) {
        dist.set(id, -Infinity);
        t.paint(id, "bad");
        t.note(id, "−∞");
      }
      step({
        op: "Spread the effect",
        lines: [11],
        text: `Anything reachable from the cycle can be made arbitrarily cheap too: ${formatList(t.names([...affected].sort()))} ${affected.size === 1 ? "has" : "have"} no shortest distance.`,
      });
    }

    const { path, ...end } = concludePaths(t, input, { dist, previous });
    step({ op: "Finished", lines: affected.size > 0 ? [11] : [8], ...end });
    return { dist, previous, path, affected, rounds: round };
  },
});
