import { GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { SPANNING_TREE_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { EdgeId, VertexId } from "@/types/graph";
import { compareLabels } from "@/utils/graph";
import { MinHeap } from "@/utils/min-heap";
import { describeSpanning, SPANNING_TREE_LEGEND, spanningTreeIssue } from "./spanning-trees";
import { sourceIssue } from "./traversal";

export const prim = defineAlgorithm({
  pseudocode: [
    "PRIM(G, s)",
    "  T ← {s}; PQ ← edges leaving s",
    "  while PQ is not empty",
    "    (u, v) ← EXTRACT-MIN(PQ)",
    "    if v is already in T: reject the edge",
    "    add v and the edge (u, v) to T",
    "    insert the edges from v to vertices outside T",
    "  if vertices remain: start another tree",
  ],
  legend: SPANNING_TREE_LEGEND,
  facts: [
    [
      "Cut property",
      "For any split of the vertices, a cheapest edge crossing the split belongs to some minimum spanning tree.",
    ],
  ],
  fields: { graph: graphField(SPANNING_TREE_EXAMPLE, { weighted: true, needsSource: true }) },
  check: ({ graph }) => sourceIssue(graph) ?? spanningTreeIssue(graph),
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const inTree = new Set<VertexId>();
    const chosen: EdgeId[] = [];
    let total = 0;
    let trees = 0;
    type Entry = { u: VertexId; v: VertexId; w: number; edge: EdgeId };
    const label = (e: Entry) => `${t.name(e.u)}–${t.name(e.v)}`;
    const queue = new MinHeap<Entry>((a, b) => a.w - b.w || compareLabels(label(a), label(b)));

    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        counters: { "total weight": total, "edges chosen": chosen.length },
        views: [
          {
            kind: "sequence",
            title: "Priority queue",
            hint: "cheapest first",
            items: queue.toSorted().map((e) => ({
              id: `${e.edge}-${e.u}`,
              label: `${label(e)}: ${e.w}`,
              tone: inTree.has(e.v) ? "off" : "frontier",
            })),
          },
          t.sequence("Vertices in the tree", inTree),
        ],
      });
    const include = (id: VertexId) => {
      inTree.add(id);
      t.paint(id, "current");
      for (const { vertex, edge, weight } of t.neighbors(id)) {
        if (inTree.has(vertex)) continue;
        queue.push({ u: id, v: vertex, w: weight, edge });
        t.paintEdge(edge, "frontier");
      }
    };

    const starts = [input.source ?? "", ...t.ids];
    for (const start of starts) {
      if (inTree.has(start)) continue;
      trees++;
      include(start);
      step({
        op: trees === 1 ? "Start" : "Start another tree",
        lines: trees === 1 ? [1, 2] : [8],
        text:
          trees === 1
            ? `The tree begins with ${t.name(start)}. Its edges become candidates.`
            : `No edge connects the finished tree to ${t.name(start)}, so a new tree begins there.`,
      });
      t.paint(start, "done");

      for (let e = queue.pop(); e; e = queue.pop()) {
        const vars = { u: t.name(e.u), v: t.name(e.v), w: e.w };
        if (inTree.has(e.v)) {
          if (!chosen.includes(e.edge)) t.paintEdge(e.edge, "off");
          step({
            op: "Reject edge",
            lines: [4, 5],
            text: `Both ends of ${label(e)} are already in the tree, so adding it would close a cycle.`,
            vars,
          });
          continue;
        }
        total += e.w;
        chosen.push(e.edge);
        t.paintEdge(e.edge, "done");
        include(e.v);
        step({
          op: "Add edge",
          lines: [4, 6, 7],
          text: `${label(e)} with weight ${e.w} is the cheapest edge leaving the tree. By the cut property it is safe to add.`,
          vars,
        });
        t.paint(e.v, "done");
      }
    }
    const { text, result } = describeSpanning(trees, total);
    step({ op: "Finished", lines: [3], text, result });
    return { total, edges: chosen, trees };
  },
});
