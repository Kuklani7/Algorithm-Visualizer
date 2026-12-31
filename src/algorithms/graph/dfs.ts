import { SnapshotHistory, type ExecutionHistory } from "@/engine/history";
import type { AlgorithmDefinition, GraphAlgorithmInput } from "@/types/algorithm";
import type { AuxiliaryStructure } from "@/types/execution";
import type { VertexId } from "@/types/graph";
import { TraversalState } from "./traversal-state";

const PSEUDOCODE = [
  "DFS(G, s)",
  "  mark every vertex undiscovered",
  "  VISIT(s)",
  "",
  "VISIT(u)",
  "  mark u discovered; append u to order",
  "  for each neighbor v of u, A to Z",
  "    if v is not discovered",
  "      parent[v] ← u",
  "      VISIT(v)",
  "  mark u completed",
  "  return to caller",
] as const;

function runDfs({ graph, source }: GraphAlgorithmInput): ExecutionHistory {
  if (source === null || !graph.vertices.some((v) => v.id === source)) {
    return new SnapshotHistory([]);
  }

  const state = new TraversalState(graph);
  const callStack: VertexId[] = [];
  let visitCount = 0;

  const structure = (): AuxiliaryStructure => ({
    kind: "stack",
    name: "Call stack",
    items: callStack.map((id) => ({ id, label: `VISIT(${id})` })),
  });
  const variables = (u: VertexId, v?: VertexId) => [
    { name: "u", value: u },
    { name: "v", value: v ?? "–" },
    { name: "depth", value: String(callStack.length) },
  ];

  // Recursion mirrors the pseudocode exactly; graph size is bounded, so depth is too.
  const visit = (u: VertexId, parent: VertexId | null) => {
    callStack.push(u);
    state.discover(u, `#${++visitCount}`);
    state.setCurrent(u);
    state.appendToOrder(u);
    state.record({
      operation: "Visit",
      lines: [5, 6],
      explanation: `VISIT(${u}) begins. Vertex ${u} is marked as discovered and its call is pushed onto the stack.`,
      structure: structure(),
      variables: variables(u),
    });

    for (const { vertex: v, edge } of state.adjacency.get(u) ?? []) {
      state.record({
        operation: "Examine edge",
        lines: [7],
        explanation: `Examining the edge from ${u} to ${v}.`,
        structure: structure(),
        variables: variables(u, v),
        activeEdge: edge,
      });

      if (state.isDiscovered(v)) {
        state.record({
          operation: "Skip",
          lines: [8],
          explanation:
            v === parent
              ? `Vertex ${v} is the vertex we came from and is already discovered, so it is skipped.`
              : `Vertex ${v} has already been discovered, so it is skipped.`,
          structure: structure(),
          variables: variables(u, v),
          activeEdge: edge,
        });
        continue;
      }

      state.addTreeEdge(edge);
      state.record({
        operation: "Recurse",
        lines: [8, 9, 10],
        explanation: `Vertex ${v} has not been discovered. ${u} pauses here while the search goes deeper into ${v}.`,
        structure: structure(),
        variables: variables(u, v),
      });

      visit(v, u);

      state.setCurrent(u);
      state.record({
        operation: "Backtrack",
        lines: [12, 7],
        explanation: `VISIT(${v}) returned. Backtracking to ${u}, which continues with its next neighbor.`,
        structure: structure(),
        variables: variables(u),
        activeEdge: edge,
      });
    }

    state.complete(u);
    state.record({
      operation: "Complete",
      lines: [11],
      explanation: `Vertex ${u} has no undiscovered neighbors left, so it is complete.`,
      structure: structure(),
      variables: variables(u),
    });
    callStack.pop();
  };

  state.record({
    operation: "Initialize",
    lines: [1, 2, 3],
    explanation: `Every vertex starts undiscovered. The search begins by calling VISIT(${source}).`,
    structure: structure(),
  });
  visit(source, null);
  return state.finish(source, { lines: [3], structure: structure() });
}

export const dfs: AlgorithmDefinition = {
  id: "dfs",
  name: "Depth-First Search",
  shortName: "DFS",
  category: "Graph traversal",
  description:
    "Follows one path as far as it can go, then backtracks to the most recent vertex that still has unexplored neighbors.",
  timeComplexity: "O(V + E)",
  spaceComplexity: "O(V)",
  complexityNote:
    "Assumes an adjacency list. Space covers the call stack and discovered set, not the stored visualization history.",
  pseudocode: PSEUDOCODE,
  run: runDfs,
};
