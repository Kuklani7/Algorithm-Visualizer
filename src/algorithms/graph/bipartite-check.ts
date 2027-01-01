import {
  directionIssue,
  EMPTY_GRAPH_ISSUE,
  GraphTrace,
  graphField,
  tracePath,
} from "@/algorithms/shared/graph-trace";
import { BIPARTITE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { groupTone } from "@/types/view";

export const bipartiteCheck = defineAlgorithm({
  pseudocode: [
    "IS-BIPARTITE(G)",
    "  for each uncolored vertex s, A to Z",
    "    color[s] ← 1; ENQUEUE(Q, s)",
    "    while Q is not empty",
    "      u ← DEQUEUE(Q)",
    "      for each neighbor v of u",
    "        if v is uncolored",
    "          color[v] ← 3 − color[u]; ENQUEUE(Q, v)",
    "        else if color[v] = color[u]",
    "          return the odd cycle through (u, v)",
    "  return the two color classes",
  ],
  legend: [
    ["idle", "Uncolored"],
    ["g0", "Color 1"],
    ["g1", "Color 2"],
    ["compare", "Edge being checked"],
    ["done", "Checked edge"],
    ["bad", "Conflict, odd cycle"],
  ],
  fields: { graph: graphField(BIPARTITE_EXAMPLE) },
  check({ graph }) {
    if (graph.graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
    return directionIssue(
      graph,
      false,
      "Bipartite checking treats edges as undirected, because a coloring does not depend on direction.",
      ["cycle-detection"],
    );
  },
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const color = new Map<VertexId, 1 | 2>();
    const parent = new Map<VertexId, VertexId>();
    const queue: VertexId[] = [];
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        views: [
          t.sequence("Queue", queue, "front → back"),
          {
            kind: "buckets",
            title: "Color classes",
            buckets: ([1, 2] as const).map((c) => ({
              label: String(c),
              tone: groupTone(c - 1),
              items: t.ids.filter((id) => color.get(id) === c).map((id) => ({ label: t.name(id) })),
            })),
          },
        ],
      });
    const paint = (id: VertexId, c: 1 | 2) => {
      color.set(id, c);
      t.paint(id, groupTone(c - 1));
      t.note(id, String(c));
      queue.push(id);
    };

    for (const s of t.ids) {
      if (color.has(s)) continue;
      paint(s, 1);
      step({
        op: "Start",
        lines: [2, 3],
        text: `${t.name(s)} is uncolored. It can safely take color 1, since nothing colored is connected to it.`,
      });
      for (let u = queue.shift(); u !== undefined; u = queue.shift()) {
        const own = color.get(u) ?? 1;
        for (const { vertex: v, edge } of t.neighbors(u)) {
          const vars = { u: t.name(u), v: t.name(v) };
          if (!color.has(v)) {
            parent.set(v, u);
            paint(v, own === 1 ? 2 : 1);
            step({
              op: "Color",
              lines: [5, 6, 7, 8],
              text: `${t.name(v)} must differ from ${t.name(u)}, so it gets color ${color.get(v)}.`,
              vars,
              active: edge,
            });
          } else if (color.get(v) === own) {
            // Both tree paths lead to the same root. Dropping what they share leaves the odd cycle.
            const left = tracePath(parent, s, u) ?? [];
            const right = tracePath(parent, s, v) ?? [];
            while (left.length > 1 && right.length > 1 && left[1] === right[1]) {
              left.shift();
              right.shift();
            }
            const cycle = [...left, ...right.slice(1).reverse()];
            step({
              op: "Conflict",
              lines: [9],
              text: `${t.name(u)} and ${t.name(v)} are connected but share color ${own}.`,
              vars,
              active: edge,
            });
            cycle.forEach((id, i) => {
              t.paint(id, "bad");
              const next = cycle[(i + 1) % cycle.length];
              const link = t.neighbors(id).find((n) => n.vertex === next);
              if (link) t.paintEdge(link.edge, "bad");
            });
            step({
              op: "Finished",
              lines: [10],
              text: `Following both vertices back to where their paths split gives a cycle of ${cycle.length} edges. Colors must alternate around a cycle, which is impossible when its length is odd.`,
              result: `Not bipartite: odd cycle ${t.names([...cycle, cycle[0] ?? ""]).join(" → ")}`,
            });
            return { bipartite: false as const, cycle, color };
          } else {
            step({
              op: "Check",
              lines: [6, 9],
              text: `${t.name(u)} and ${t.name(v)} already have different colors.`,
              vars,
              active: edge,
            });
          }
          t.paintEdge(edge, "done");
        }
      }
    }
    step({
      op: "Finished",
      lines: [11],
      text: "Every edge joins two different colors.",
      result: "Bipartite",
    });
    return { bipartite: true as const, cycle: null, color };
  },
});
