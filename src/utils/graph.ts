import type { Edge, EdgeId, Graph, Point, Vertex, VertexId } from "@/types/graph";

export const MAX_VERTICES = 16;
const LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export interface Neighbor {
  readonly vertex: VertexId;
  readonly edge: EdgeId;
}

export type AdjacencyList = ReadonlyMap<VertexId, readonly Neighbor[]>;

export function createEdge(source: VertexId, target: VertexId): Edge {
  return { id: `${source}->${target}`, source, target };
}

/** Builds an adjacency list whose neighbors are in alphabetical order. */
export function buildAdjacencyList(graph: Graph): AdjacencyList {
  const adjacency = new Map<VertexId, Neighbor[]>(graph.vertices.map((v) => [v.id, []]));
  for (const { id, source, target } of graph.edges) {
    adjacency.get(source)?.push({ vertex: target, edge: id });
    if (!graph.directed) adjacency.get(target)?.push({ vertex: source, edge: id });
  }
  for (const neighbors of adjacency.values()) {
    neighbors.sort((a, b) => (a.vertex < b.vertex ? -1 : 1));
  }
  return adjacency;
}

export function findEdge(graph: Graph, a: VertexId, b: VertexId): Edge | undefined {
  return graph.edges.find(
    (e) =>
      (e.source === a && e.target === b) || (!graph.directed && e.source === b && e.target === a),
  );
}

/** First unused letter, so deleting C and adding a vertex brings C back. */
export function nextLabel(graph: Graph): string | null {
  if (graph.vertices.length >= MAX_VERTICES) return null;
  const used = new Set(graph.vertices.map((v) => v.label));
  return LABELS.find((label) => !used.has(label)) ?? null;
}

export function firstVertexId(graph: Graph): VertexId | null {
  return graph.vertices.map((v) => v.id).sort()[0] ?? null;
}

export function addVertex(graph: Graph, position: Point): Graph {
  const label = nextLabel(graph);
  if (!label) return graph;
  const vertex: Vertex = { id: label, label, x: position.x, y: position.y };
  return { ...graph, vertices: [...graph.vertices, vertex] };
}

export function moveVertex(graph: Graph, id: VertexId, { x, y }: Point): Graph {
  return { ...graph, vertices: graph.vertices.map((v) => (v.id === id ? { ...v, x, y } : v)) };
}

export function removeVertex(graph: Graph, id: VertexId): Graph {
  return {
    ...graph,
    vertices: graph.vertices.filter((v) => v.id !== id),
    edges: graph.edges.filter((e) => e.source !== id && e.target !== id),
  };
}

export function addEdge(graph: Graph, source: VertexId, target: VertexId): Graph {
  if (source === target || findEdge(graph, source, target)) return graph;
  return { ...graph, edges: [...graph.edges, createEdge(source, target)] };
}

export function removeEdge(graph: Graph, id: EdgeId): Graph {
  return { ...graph, edges: graph.edges.filter((e) => e.id !== id) };
}

/** Switching to undirected merges reciprocal pairs, which would become duplicates. */
export function setDirected(graph: Graph, directed: boolean): Graph {
  const base: Graph = { ...graph, directed, edges: [] };
  return {
    ...base,
    edges: graph.edges.reduce<Edge[]>((kept, edge) => {
      if (!findEdge({ ...base, edges: kept }, edge.source, edge.target)) kept.push(edge);
      return kept;
    }, []),
  };
}

/** A position near `center` that does not cover an existing vertex. */
export function findFreePosition(graph: Graph, center: Point): Point {
  const spacing = 70;
  for (let i = 0; i < 200; i++) {
    const radius = spacing * 0.6 * Math.sqrt(i);
    const angle = i * 2.4;
    const point = {
      x: center.x + radius * Math.cos(angle),
      y: center.y + radius * Math.sin(angle),
    };
    if (graph.vertices.every((v) => Math.hypot(v.x - point.x, v.y - point.y) >= spacing)) {
      return point;
    }
  }
  return center;
}
