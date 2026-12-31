import type { ExecutionHistory } from "@/engine/history";
import type { Graph, VertexId } from "./graph";

export type AlgorithmId = "bfs" | "dfs";

export interface GraphAlgorithmInput {
  readonly graph: Graph;
  /** `null` when the graph is empty. */
  readonly source: VertexId | null;
}

export interface AlgorithmDefinition {
  readonly id: AlgorithmId;
  readonly name: string;
  readonly shortName: string;
  readonly category: string;
  readonly description: string;
  readonly timeComplexity: string;
  readonly spaceComplexity: string;
  readonly complexityNote: string;
  readonly pseudocode: readonly string[];
  /** Pure and deterministic: equal inputs produce equal histories. */
  readonly run: (input: GraphAlgorithmInput) => ExecutionHistory;
}
