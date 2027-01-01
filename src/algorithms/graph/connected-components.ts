import {
  directionIssue,
  EMPTY_GRAPH_ISSUE,
  GraphTrace,
  graphField,
} from "@/algorithms/shared/graph-trace";
import { COMPONENTS_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { groupTone } from "@/types/view";

export const connectedComponents = defineAlgorithm({
  pseudocode: [
    "CONNECTED-COMPONENTS(G)",
    "  count ← 0",
    "  for each vertex s, A to Z",
    "    if s has no component",
    "      count ← count + 1",
    "      BFS from s, giving every vertex",
    "        it reaches the number count",
    "  return count",
  ],
  legend: [
    ["idle", "Unassigned"],
    ["current", "Current"],
    ["g0", "Component 1"],
    ["g1", "Component 2"],
    ["g2", "Component 3, and so on"],
  ],
  fields: { graph: graphField(COMPONENTS_EXAMPLE) },
  check({ graph }) {
    if (graph.graph.vertices.length === 0) return EMPTY_GRAPH_ISSUE;
    return directionIssue(
      graph,
      false,
      "Connected components are defined for undirected graphs. With one-way edges, being able to go there does not mean being able to come back.",
      ["kosaraju", "tarjan"],
    );
  },
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const component = new Map<VertexId, number>();
    let count = 0;
    let queue: VertexId[] = [];
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        counters: { components: count },
        views: [
          t.sequence("Queue", queue, "front → back"),
          {
            kind: "buckets",
            title: "Components",
            buckets: Array.from({ length: count }, (_, i) => ({
              label: String(i + 1),
              tone: groupTone(i),
              items: t.ids
                .filter((id) => component.get(id) === i + 1)
                .map((id) => ({ label: t.name(id) })),
            })),
          },
        ],
      });
    const assign = (id: VertexId) => {
      component.set(id, count);
      t.paint(id, groupTone(count - 1));
      t.note(id, String(count));
      queue.push(id);
    };

    step({ op: "Initialize", lines: [1, 2], text: "No vertex belongs to a component yet." });
    for (const s of t.ids) {
      if (component.has(s)) continue;
      count++;
      queue = [];
      assign(s);
      step({
        op: "New component",
        lines: [3, 4, 5],
        text: `${t.name(s)} was not reached by any earlier search, so it starts component ${count}.`,
      });
      for (let u = queue.shift(); u !== undefined; u = queue.shift()) {
        const added: VertexId[] = [];
        t.paint(u, "current");
        for (const { vertex, edge } of t.neighbors(u)) {
          t.paintEdge(edge, groupTone(count - 1));
          if (component.has(vertex)) continue;
          assign(vertex);
          added.push(vertex);
        }
        step({
          op: "Expand",
          lines: [6, 7],
          text:
            added.length > 0
              ? `From ${t.name(u)} the search reaches ${t.names(added).join(", ")}, which ${added.length === 1 ? "joins" : "join"} component ${count}.`
              : `${t.name(u)} has no unassigned neighbors.`,
        });
        t.paint(u, groupTone(count - 1));
      }
    }
    step({
      op: "Finished",
      lines: [8],
      text: "Every vertex has a component.",
      result: `${count} connected ${count === 1 ? "component" : "components"}`,
    });
    return { count, component };
  },
});
