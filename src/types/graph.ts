export type VertexId = string;
export type EdgeId = string;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Vertex extends Point {
  readonly id: VertexId;
  readonly label: string;
}

/** In an undirected graph, `source` and `target` only record the order of creation. */
export interface Edge {
  readonly id: EdgeId;
  readonly source: VertexId;
  readonly target: VertexId;
}

export interface Graph {
  readonly directed: boolean;
  readonly vertices: readonly Vertex[];
  readonly edges: readonly Edge[];
}

export type EditorMode = "select" | "add-vertex" | "add-edge" | "delete" | "set-start";

export interface Selection {
  readonly kind: "vertex" | "edge";
  readonly id: string;
}
