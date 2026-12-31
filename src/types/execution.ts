import type { EdgeId, VertexId } from "./graph";

export type VertexStatus = "unvisited" | "discovered" | "current" | "completed" | "unreachable";
export type EdgeStatus = "inactive" | "active" | "tree";

export interface AuxiliaryItem {
  readonly id: string;
  readonly label: string;
}

/** The data structure driving the algorithm: BFS's queue or DFS's call stack. */
export interface AuxiliaryStructure {
  readonly kind: "queue" | "stack";
  readonly name: string;
  /** Queue: front first. Stack: bottom first. */
  readonly items: readonly AuxiliaryItem[];
}

export interface Variable {
  readonly name: string;
  readonly value: string;
}

/**
 * A self-contained picture of the algorithm at one moment. Rendering a step never
 * requires any other step, which is what makes backward navigation exact.
 */
export interface ExecutionStep {
  readonly index: number;
  /** Short name of the operation, e.g. "Dequeue" or "Backtrack". */
  readonly operation: string;
  /** 1-based pseudocode lines being executed. */
  readonly lines: readonly number[];
  readonly explanation: string;
  readonly current: VertexId | null;
  readonly vertexStatus: Readonly<Record<VertexId, VertexStatus>>;
  readonly edgeStatus: Readonly<Record<EdgeId, EdgeStatus>>;
  /** Small per-vertex annotations, e.g. "d=2" for BFS distance. */
  readonly annotations: Readonly<Record<VertexId, string>>;
  readonly visited: readonly VertexId[];
  readonly traversalOrder: readonly VertexId[];
  readonly structure: AuxiliaryStructure;
  readonly variables: readonly Variable[];
}
