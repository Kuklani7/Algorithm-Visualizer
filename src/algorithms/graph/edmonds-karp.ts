import { directionIssue, GraphTrace, graphField } from "@/algorithms/shared/graph-trace";
import { FLOW_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { Edge, EdgeId, VertexId } from "@/types/graph";
import type { TableView } from "@/types/view";
import { formatList } from "@/utils/format";
import { compareLabels } from "@/utils/graph";
import { endpointsIssue } from "./traversal";

/** One way to change the flow: use free capacity, or take back flow that was sent before. */
interface Arc {
  readonly edge: Edge;
  readonly to: VertexId;
  readonly isReverse: boolean;
}

export const edmondsKarp = defineAlgorithm({
  pseudocode: [
    "EDMONDS-KARP(G, s, t)",
    "  flow(e) ← 0 for every edge e",
    "  repeat",
    "    BFS from s over residual edges:",
    "      forward  (u, v) has capacity − flow left",
    "      backward (v, u) has flow(u, v) to give back",
    "    if t was not reached: stop",
    "    b ← smallest residual capacity on the path",
    "    add b on forward edges, subtract b on backward edges",
    "  S ← vertices reached by the last BFS",
    "  the edges from S to the rest are a minimum cut",
  ],
  legend: [
    ["idle", "Not reached"],
    ["frontier", "Reached by the search"],
    ["current", "Current"],
    ["compare", "Residual edge being used"],
    ["path", "Augmenting path, then minimum cut"],
    ["done", "Source side of the cut"],
  ],
  facts: [
    ["Edge labels", "Flow / capacity. The weight of an edge is its capacity."],
    [
      "Backward edges",
      "Sending flow back along an edge cancels earlier flow. It lets the algorithm correct a path that turned out to block others.",
    ],
  ],
  fields: {
    graph: graphField(FLOW_EXAMPLE, { weighted: true, needsSource: true, needsTarget: true }),
  },
  check({ graph: input }) {
    const missing = endpointsIssue(input);
    if (missing) return missing;
    const direction = directionIssue(
      input,
      true,
      "Flow has a direction. Make the edges directed to use their weights as capacities.",
      ["kruskal", "bipartite-matching"],
    );
    if (direction) return direction;
    if (input.source === input.target)
      return {
        message: "Source and sink are the same vertex. Choose another target with the flag tool.",
      };
    const negative = input.graph.edges.find((e) => e.weight < 0);
    if (negative) {
      const name = (id: VertexId) => input.graph.vertices.find((v) => v.id === id)?.label ?? id;
      return {
        message: `The edge ${name(negative.source)} → ${name(negative.target)} has the capacity ${negative.weight}. A capacity cannot be negative.`,
        suggestions: ["bellman-ford"],
      };
    }
    return null;
  },
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const [s, sink] = [input.source ?? "", input.target ?? ""];
    const flow = new Map<EdgeId, number>(input.graph.edges.map((e) => [e.id, 0]));
    const flowOf = (e: Edge) => flow.get(e.id) ?? 0;
    const arcs = new Map<VertexId, Arc[]>(t.ids.map((id) => [id, []]));
    for (const edge of input.graph.edges) {
      arcs.get(edge.source)?.push({ edge, to: edge.target, isReverse: false });
      arcs.get(edge.target)?.push({ edge, to: edge.source, isReverse: true });
    }
    for (const list of arcs.values())
      list.sort(
        (a, b) =>
          compareLabels(t.name(a.to), t.name(b.to)) || Number(a.isReverse) - Number(b.isReverse),
      );
    const residual = ({ edge, isReverse }: Arc) =>
      isReverse ? flowOf(edge) : edge.weight - flowOf(edge);
    const edgeName = (e: Edge) => `${t.name(e.source)} → ${t.name(e.target)}`;
    const named = [...input.graph.edges].sort((a, b) => compareLabels(edgeName(a), edgeName(b)));
    let value = 0;
    let rounds = 0;

    const residualTable = (active?: Arc): TableView => ({
      kind: "table",
      title: "Residual network",
      corner: "Edge",
      columns: named.map(edgeName),
      rows: [
        {
          label: "Forward, still free",
          cells: named.map((e) => ({
            value: String(e.weight - flowOf(e)),
            ...(active?.edge === e && !active.isReverse && { tone: "compare" as const }),
          })),
        },
        {
          label: "Backward, can be undone",
          cells: named.map((e) => ({
            value: String(flowOf(e)),
            ...(active?.edge === e && active.isReverse && { tone: "compare" as const }),
          })),
        },
      ],
    });
    const step = (details: Parameters<GraphTrace["step"]>[0], queue: VertexId[], active?: Arc) =>
      t.step({
        ...details,
        ...(active && { active: active.edge.id }),
        edgeLabels: Object.fromEntries(
          input.graph.edges.map((e) => [e.id, `${flowOf(e)}/${e.weight}`]),
        ),
        counters: { "flow value": value, "augmenting paths": rounds },
        views: [residualTable(active), t.sequence("Queue", queue, "front → back")],
      });
    const clear = () => {
      for (const id of t.ids) {
        t.paint(id, "idle");
        t.note(id, "");
      }
      for (const e of input.graph.edges) t.paintEdge(e.id, "idle");
    };

    step(
      {
        op: "Initialize",
        lines: [1, 2],
        text: "No flow is sent yet. Every edge offers its whole capacity.",
      },
      [],
    );
    let reached = new Map<VertexId, Arc | null>();
    for (;;) {
      clear();
      reached = new Map([[s, null]]);
      const queue: VertexId[] = [s];
      t.paint(s, "frontier");
      step(
        {
          op: "Start search",
          lines: [3, 4],
          text: `Look for a path from ${t.name(s)} to ${t.name(sink)} with room for more flow. BFS finds one with the fewest edges.`,
        },
        queue,
      );
      for (let u = queue.shift(); u !== undefined && !reached.has(sink); u = queue.shift()) {
        t.paint(u, "current");
        for (const arc of arcs.get(u) ?? []) {
          if (reached.has(arc.to) || residual(arc) === 0) continue;
          reached.set(arc.to, arc);
          queue.push(arc.to);
          t.paint(arc.to, "frontier");
          step(
            {
              op: arc.isReverse ? "Backward edge" : "Forward edge",
              lines: arc.isReverse ? [4, 6] : [4, 5],
              text: arc.isReverse
                ? `${edgeName(arc.edge)} carries ${flowOf(arc.edge)}. Giving some of it back leads from ${t.name(u)} to ${t.name(arc.to)}.`
                : `${edgeName(arc.edge)} still has room for ${residual(arc)}, so ${t.name(arc.to)} is reached.`,
              vars: { u: t.name(u), v: t.name(arc.to), residual: residual(arc) },
            },
            queue,
            arc,
          );
          if (arc.to === sink) break;
        }
        t.paint(u, "frontier");
      }
      if (!reached.has(sink)) break;

      const path: Arc[] = [];
      for (let at = sink; ;) {
        const arc = reached.get(at);
        if (!arc) break;
        path.unshift(arc);
        at = arc.isReverse ? arc.edge.target : arc.edge.source;
      }
      const bottleneck = Math.min(...path.map(residual));
      const vertices = [s, ...path.map((a) => a.to)];
      const capacities = path.map(residual);
      for (const id of vertices) t.paint(id, "path");
      for (const arc of path) t.paintEdge(arc.edge.id, "path");
      const route = t.names(vertices).join(" → ");
      step(
        {
          op: "Bottleneck",
          lines: [8],
          text: `The path ${route} can take ${bottleneck} more, limited by its tightest edge.`,
          formula: `min(${capacities.join(", ")}) = ${bottleneck}`,
          vars: { b: bottleneck },
        },
        [],
      );
      for (const arc of path)
        flow.set(arc.edge.id, flowOf(arc.edge) + (arc.isReverse ? -bottleneck : bottleneck));
      value += bottleneck;
      rounds++;
      const undone = path.filter((a) => a.isReverse).map((a) => edgeName(a.edge));
      step(
        {
          op: "Augment",
          lines: [9],
          text: `${bottleneck} more units flow along ${route}.${undone.length > 0 ? ` On ${formatList(undone)} the flow shrinks, because the path uses it backward.` : ""}`,
          vars: { b: bottleneck },
        },
        [],
      );
    }

    clear();
    const side = t.ids.filter((id) => reached.has(id));
    for (const id of t.ids) t.paint(id, reached.has(id) ? "done" : "idle");
    const cut = named.filter((e) => reached.has(e.source) && !reached.has(e.target));
    for (const e of cut) t.paintEdge(e.id, "path");
    const capacity = cut.reduce((sum, e) => sum + e.weight, 0);
    step(
      {
        op: "Minimum cut",
        lines: [7, 10, 11],
        text:
          cut.length > 0
            ? `The sink cannot be reached any more. Only {${t.names(side).join(", ")}} can, and the edges leaving it, ${formatList(cut.map(edgeName))}, are full.`
            : `No edge leads from {${t.names(side).join(", ")}} toward the sink, so nothing can flow.`,
        formula: `${cut.length > 0 ? cut.map((e) => e.weight).join(" + ") : "0"} = ${capacity}`,
      },
      [],
    );
    step(
      {
        op: "Finished",
        lines: [11],
        text: "The flow equals the capacity of this cut. Every flow has to cross the cut, so no larger flow exists.",
        result: `Maximum flow ${value}, minimum cut ${capacity}`,
      },
      [],
    );
    return { value, flow, side, cut: cut.map((e) => e.id) };
  },
});
