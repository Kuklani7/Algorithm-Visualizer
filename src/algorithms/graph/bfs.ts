import { SnapshotHistory, type ExecutionHistory } from "@/engine/history";
import type { AlgorithmDefinition, GraphAlgorithmInput } from "@/types/algorithm";
import type { AuxiliaryStructure } from "@/types/execution";
import type { VertexId } from "@/types/graph";
import { Queue } from "@/utils/queue";
import { TraversalState } from "./traversal-state";

const PSEUDOCODE = [
  "BFS(G, s)",
  "  mark s discovered; dist[s] ← 0",
  "  Q ← empty queue; ENQUEUE(Q, s)",
  "  while Q is not empty",
  "    u ← DEQUEUE(Q); append u to order",
  "    for each neighbor v of u, A to Z",
  "      if v is not discovered",
  "        mark v discovered; parent[v] ← u",
  "        dist[v] ← dist[u] + 1",
  "        ENQUEUE(Q, v)",
  "    mark u processed",
] as const;

function runBfs({ graph, source }: GraphAlgorithmInput): ExecutionHistory {
  if (source === null || !graph.vertices.some((v) => v.id === source)) {
    return new SnapshotHistory([]);
  }

  const state = new TraversalState(graph);
  const queue = new Queue<VertexId>();
  const distance = new Map<VertexId, number>([[source, 0]]);

  const structure = (): AuxiliaryStructure => ({
    kind: "queue",
    name: "Queue",
    items: queue.toArray().map((id) => ({ id, label: id })),
  });
  const variables = (u: VertexId, v?: VertexId) => [
    { name: "u", value: u },
    { name: "v", value: v ?? "–" },
    { name: "dist[u]", value: String(distance.get(u)) },
  ];

  state.discover(source, "d=0");
  state.record({
    operation: "Initialize",
    lines: [1, 2],
    explanation: `Start at vertex ${source}. It is marked as discovered at distance 0.`,
    structure: structure(),
  });

  queue.enqueue(source);
  state.record({
    operation: "Enqueue",
    lines: [3],
    explanation: `Vertex ${source} has been added to the queue.`,
    structure: structure(),
  });

  for (let u = queue.dequeue(); u !== undefined; u = queue.dequeue()) {
    const uDistance = distance.get(u) ?? 0;
    state.setCurrent(u);
    state.appendToOrder(u);
    state.record({
      operation: "Dequeue",
      lines: [4, 5],
      explanation: `Vertex ${u} has been removed from the queue. Its neighbors are examined next.`,
      structure: structure(),
      variables: variables(u),
    });

    for (const { vertex: v, edge } of state.adjacency.get(u) ?? []) {
      state.record({
        operation: "Examine edge",
        lines: [6],
        explanation: `Examining the edge from ${u} to ${v}.`,
        structure: structure(),
        variables: variables(u, v),
        activeEdge: edge,
      });

      if (state.isDiscovered(v)) {
        state.record({
          operation: "Skip",
          lines: [7],
          explanation: `Vertex ${v} has already been discovered, so it is not added again.`,
          structure: structure(),
          variables: variables(u, v),
          activeEdge: edge,
        });
        continue;
      }

      distance.set(v, uDistance + 1);
      state.discover(v, `d=${uDistance + 1}`);
      state.addTreeEdge(edge);
      queue.enqueue(v);
      state.record({
        operation: "Discover",
        lines: [7, 8, 9, 10],
        explanation: `Vertex ${v} has not been discovered, so it is added to the queue at distance ${uDistance + 1}.`,
        structure: structure(),
        variables: variables(u, v),
      });
    }

    state.complete(u);
    state.record({
      operation: "Process",
      lines: [11],
      explanation: `Every neighbor of ${u} has been examined, so ${u} is fully processed.`,
      structure: structure(),
      variables: variables(u),
    });
  }

  return state.finish(source, { lines: [4], structure: structure() });
}

export const bfs: AlgorithmDefinition = {
  id: "bfs",
  name: "Breadth-First Search",
  shortName: "BFS",
  category: "Graph traversal",
  description:
    "Explores a graph in rings around the start vertex, finishing every vertex at one distance before moving to the next.",
  timeComplexity: "O(V + E)",
  spaceComplexity: "O(V)",
  complexityNote:
    "Assumes an adjacency list. Space covers the queue and discovered set, not the stored visualization history.",
  pseudocode: PSEUDOCODE,
  run: runBfs,
};
