export type VertexId = string;
export type EdgeId = string;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** `id` never changes; `label` is what people see and what ties are broken on. */
export interface Vertex extends Point {
  readonly id: VertexId;
  readonly label: string;
}

/** In an undirected graph, `source` and `target` only record the order of creation. */
export interface Edge {
  readonly id: EdgeId;
  readonly source: VertexId;
  readonly target: VertexId;
  readonly weight: number;
}

export interface Graph {
  readonly directed: boolean;
  readonly vertices: readonly Vertex[];
  readonly edges: readonly Edge[];
}

/** A graph together with the endpoints an algorithm should use. */
export interface GraphInput {
  readonly graph: Graph;
  readonly source: VertexId | null;
  readonly target: VertexId | null;
}

export type EditorMode =
  "select" | "add-vertex" | "add-edge" | "delete" | "set-start" | "set-target";

export interface Selection {
  readonly kind: "vertex" | "edge";
  readonly id: string;
}
