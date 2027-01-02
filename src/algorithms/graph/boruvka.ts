import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { SPANNING_TREE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { Edge, EdgeId, VertexId } from "@/types/graph";
import { groupTone } from "@/types/view";
import { formatList } from "@/utils/format";
import { compareLabels } from "@/utils/graph";
import { UnionFind } from "@/utils/union-find";
import { describeSpanning, spanningTreeIssue } from "./spanning-trees";

export const boruvka = defineAlgorithm({
  pseudocode: [
    "BORUVKA(G)",
    "  every vertex is a component",
    "  repeat",
    "    for each component C",
    "      cheapest[C] ← the lightest edge that leaves C",
    "    for each component C with an edge cheapest[C]",
    "      if its ends are still in different components",
    "        add the edge and merge the two components",
    "  until no edge leaves any component",
  ],
  legend: [
    ["g0", "Color of a component"],
    ["compare", "Lightest edge of a component"],
    ["done", "In the tree"],
    ["off", "Inside one component"],
  ],
  facts: [
    [
      "Ties",
      "Edges of equal weight are ordered by name. Without a fixed order, two components could choose different edges of the same weight and close a cycle.",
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
    const chosen: EdgeId[] = [];
    let total = 0;
    let round = 0;
    const components = () => {
      const groups = new Map<VertexId, VertexId[]>();
      for (const id of t.ids) {
        const root = sets.find(id);
        groups.set(root, [...(groups.get(root) ?? []), id]);
      }
      return [...groups.entries()];
    };
    const paint = () =>
      components().forEach(([, members], i) => {
        for (const id of members) t.paint(id, groupTone(i));
      });
    const step = (
      details: Parameters<GraphTrace["step"]>[0],
      cheapest: ReadonlyMap<VertexId, Edge> = new Map(),
    ) =>
      t.step({
        ...details,
        counters: {
          round,
          "total weight": total,
          "edges chosen": chosen.length,
          components: components().length,
        },
        views: [
          {
            kind: "buckets",
            title: "Components and their lightest edges",
            buckets: components().map(([root, members], i) => {
              const edge = cheapest.get(root);
              return {
                label: t.names(members).join(" "),
                tone: groupTone(i),
                items: edge ? [{ label: `${label(edge)}: ${edge.weight}`, tone: "compare" }] : [],
              };
            }),
          },
        ],
      });

    paint();
    step({
      op: "Initialize",
      lines: [1, 2],
      text: "Every vertex starts as its own component. In each round, all components choose an edge at the same time.",
    });
    for (;;) {
      round++;
      const cheapest = new Map<VertexId, Edge>();
      for (const e of edges) {
        const [a, b] = [sets.find(e.source), sets.find(e.target)];
        if (a === b) {
          if (!chosen.includes(e.id)) t.paintEdge(e.id, "off");
          continue;
        }
        if (!cheapest.has(a)) cheapest.set(a, e);
        if (!cheapest.has(b)) cheapest.set(b, e);
      }
      if (cheapest.size === 0) break;
      for (const [root, members] of components()) {
        const edge = cheapest.get(root);
        if (!edge) continue;
        step(
          {
            op: "Lightest edge",
            lines: [4, 5],
            text: `Round ${round}: the lightest edge that leaves {${t.names(members).join(", ")}} is ${label(edge)} with weight ${edge.weight}.`,
            active: edge.id,
          },
          cheapest,
        );
      }
      for (const edge of new Set(cheapest.values())) {
        const isJoined = !sets.union(edge.source, edge.target);
        if (isJoined) continue;
        chosen.push(edge.id);
        total += edge.weight;
        t.paintEdge(edge.id, "done");
        paint();
        step({
          op: "Merge",
          lines: [6, 7, 8],
          text: `${label(edge)} is added and its two components become one.`,
          vars: { edge: label(edge), w: edge.weight },
        });
      }
    }
    const count = components().length;
    const { text, result } = describeSpanning(count, total);
    step({
      op: "Finished",
      lines: [9],
      text:
        count > 1
          ? `No edge leaves ${formatList(components().map(([, m]) => `{${t.names(m).join(", ")}}`))}. ${text}`
          : text,
      result,
    });
    return { total, edges: chosen, trees: count };
  },
});
