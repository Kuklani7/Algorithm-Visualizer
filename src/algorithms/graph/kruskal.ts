import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { SPANNING_TREE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { Edge, EdgeId } from "@/types/graph";
import type { Tone, TreeView } from "@/types/view";
import { compareLabels } from "@/utils/graph";
import { UnionFind } from "@/utils/union-find";
import { describeSpanning, SPANNING_TREE_LEGEND, spanningTreeIssue } from "./spanning-trees";

export const kruskal = defineAlgorithm({
  pseudocode: [
    "KRUSKAL(G)",
    "  MAKE-SET(v) for every vertex v",
    "  sort the edges by weight",
    "  for each edge (u, v) in that order",
    "    if FIND(u) = FIND(v): reject, it closes a cycle",
    "    else accept the edge; UNION(u, v)",
    "    stop once V − 1 edges are accepted",
  ],
  legend: SPANNING_TREE_LEGEND.filter(([tone]) => tone !== "frontier"),
  facts: [
    [
      "Cycle property",
      "The most expensive edge on a cycle is never needed in a minimum spanning tree.",
    ],
  ],
  fields: { graph: graphField(SPANNING_TREE_EXAMPLE, { weighted: true }) },
  check: ({ graph }) => spanningTreeIssue(graph),
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const sets = new UnionFind(t.ids);
    const label = (e: Edge) => [t.name(e.source), t.name(e.target)].sort(compareLabels).join("–");
    const edges = [...input.graph.edges].sort(
      (a, b) => a.weight - b.weight || compareLabels(label(a), label(b)),
    );
    const status = new Map<EdgeId, Tone>();
    const chosen: EdgeId[] = [];
    let total = 0;
    const components = () => t.ids.length - chosen.length;

    const forest = (): TreeView => {
      const children = new Map<string, string[]>();
      const roots: string[] = [];
      for (const id of t.ids) {
        const parent = sets.parent.get(id) ?? id;
        if (parent === id) roots.push(id);
        else children.set(parent, [...(children.get(parent) ?? []), id]);
      }
      return {
        kind: "tree",
        title: "Union-Find forest",
        pointsUp: true,
        roots,
        nodes: t.ids.map((id) => ({
          id,
          label: t.name(id),
          tone: roots.includes(id) ? "g0" : "idle",
          children: children.get(id) ?? [],
        })),
      };
    };
    const step = (details: Parameters<GraphTrace["step"]>[0], current?: EdgeId) =>
      t.step({
        ...details,
        ...(current && { active: current }),
        counters: {
          "total weight": total,
          "edges chosen": chosen.length,
          components: components(),
        },
        views: [
          {
            kind: "sequence",
            title: "Edges by weight",
            items: edges.map((e) => ({
              id: e.id,
              label: `${label(e)}: ${e.weight}`,
              tone: e.id === current ? "compare" : (status.get(e.id) ?? "idle"),
            })),
          },
          forest(),
        ],
      });

    step({
      op: "Sort edges",
      lines: [1, 2, 3],
      text: "Every vertex starts as its own component, and the edges are sorted from cheapest to most expensive.",
    });
    for (const e of edges) {
      if (chosen.length === t.ids.length - 1) break;
      const [u, v] = [t.name(e.source), t.name(e.target)];
      const vars = {
        u,
        v,
        w: e.weight,
        "FIND(u)": t.name(sets.find(e.source)),
        "FIND(v)": t.name(sets.find(e.target)),
      };
      step(
        {
          op: "Consider edge",
          lines: [4],
          text: `The next cheapest edge is ${label(e)} with weight ${e.weight}. Are its ends already connected?`,
          vars,
        },
        e.id,
      );
      if (sets.union(e.source, e.target)) {
        chosen.push(e.id);
        total += e.weight;
        status.set(e.id, "done");
        t.paintEdge(e.id, "done");
        t.paint(e.source, "done");
        t.paint(e.target, "done");
        step({
          op: "Accept",
          lines: [6],
          text: `${u} and ${v} have different representatives, so ${label(e)} joins two components without closing a cycle.`,
          vars,
        });
      } else {
        status.set(e.id, "off");
        t.paintEdge(e.id, "off");
        step({
          op: "Reject",
          lines: [5],
          text: `${u} and ${v} share the representative ${vars["FIND(u)"]}. They are already connected, so ${label(e)} would close a cycle.`,
          vars,
        });
      }
    }
    const { text, result } = describeSpanning(components(), total);
    step({ op: "Finished", lines: components() === 1 ? [7] : [4], text, result });
    return { total, edges: chosen, trees: components() };
  },
});
