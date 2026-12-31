import { TraceRecorder } from "@/engine/trace-recorder";
import type { ExecutionHistory } from "@/engine/history";
import type { AuxiliaryStructure, EdgeStatus, Variable, VertexStatus } from "@/types/execution";
import type { EdgeId, Graph, VertexId } from "@/types/graph";
import { formatList } from "@/utils/format";
import { buildAdjacencyList, type AdjacencyList } from "@/utils/graph";

interface StepDetails {
  readonly operation: string;
  readonly lines: readonly number[];
  readonly explanation: string;
  readonly structure: AuxiliaryStructure;
  readonly variables?: readonly Variable[];
  readonly activeEdge?: EdgeId;
}

/** Bookkeeping shared by graph traversals: what is visited, in which order, via which edges. */
export class TraversalState {
  readonly adjacency: AdjacencyList;
  readonly #recorder = new TraceRecorder();
  readonly #vertexStatus: Record<VertexId, VertexStatus> = {};
  readonly #edgeStatus: Record<EdgeId, EdgeStatus> = {};
  readonly #annotations: Record<VertexId, string> = {};
  readonly #visited: VertexId[] = [];
  readonly #order: VertexId[] = [];
  #current: VertexId | null = null;

  constructor(graph: Graph) {
    this.adjacency = buildAdjacencyList(graph);
    for (const { id } of graph.vertices) this.#vertexStatus[id] = "unvisited";
    for (const { id } of graph.edges) this.#edgeStatus[id] = "inactive";
  }

  isDiscovered(id: VertexId): boolean {
    return this.#vertexStatus[id] !== "unvisited";
  }

  discover(id: VertexId, annotation: string): void {
    this.#vertexStatus[id] = "discovered";
    this.#annotations[id] = annotation;
    this.#visited.push(id);
  }

  appendToOrder(id: VertexId): void {
    this.#order.push(id);
  }

  /** Moves the "current" marker; the previous holder falls back to "discovered". */
  setCurrent(id: VertexId | null): void {
    if (this.#current && this.#vertexStatus[this.#current] === "current") {
      this.#vertexStatus[this.#current] = "discovered";
    }
    if (id) this.#vertexStatus[id] = "current";
    this.#current = id;
  }

  complete(id: VertexId): void {
    this.#vertexStatus[id] = "completed";
  }

  addTreeEdge(id: EdgeId): void {
    this.#edgeStatus[id] = "tree";
  }

  record({ activeEdge, variables = [], ...details }: StepDetails): void {
    this.#recorder.record({
      ...details,
      variables,
      current: this.#current,
      vertexStatus: this.#vertexStatus,
      edgeStatus: activeEdge ? { ...this.#edgeStatus, [activeEdge]: "active" } : this.#edgeStatus,
      annotations: this.#annotations,
      visited: this.#visited,
      traversalOrder: this.#order,
    });
  }

  /** Records the closing step, marking whatever was never discovered as unreachable. */
  finish(
    source: VertexId,
    details: Omit<StepDetails, "explanation" | "operation">,
  ): ExecutionHistory {
    this.setCurrent(null);
    const unreachable = Object.keys(this.#vertexStatus)
      .filter((id) => !this.isDiscovered(id))
      .sort();
    for (const id of unreachable) this.#vertexStatus[id] = "unreachable";
    this.record({
      ...details,
      operation: "Finished",
      explanation:
        "All reachable vertices have been processed." +
        (unreachable.length > 0
          ? ` No path from ${source} leads to ${formatList(unreachable)}, so ${unreachable.length === 1 ? "it was" : "they were"} never visited.`
          : ""),
    });
    return this.#recorder.finish();
  }
}
