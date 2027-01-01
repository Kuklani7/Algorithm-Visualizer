import type { Edge, EdgeId, Graph, Point, Vertex, VertexId } from "@/types/graph";

export const MAX_VERTICES = 16;
export const MAX_WEIGHT = 99;
export const MAX_LABEL_LENGTH = 3;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export interface Neighbor {
  readonly vertex: VertexId;
  readonly edge: EdgeId;
  readonly weight: number;
}
export type AdjacencyList = ReadonlyMap<VertexId, readonly Neighbor[]>;

export function createEdge(source: VertexId, target: VertexId, weight = 1): Edge {
  return { id: `${source}->${target}`, source, target, weight };
}

export function compareLabels(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function labelsOf(graph: Graph): Map<VertexId, string> {
  return new Map(graph.vertices.map((v) => [v.id, v.label]));
}

export function sortedVertices(graph: Graph): Vertex[] {
  return [...graph.vertices].sort((a, b) => compareLabels(a.label, b.label));
}

/** Adjacency list with neighbors in alphabetical order. `reverse` follows edges backwards. */
export function buildAdjacencyList(graph: Graph, reverse = false): AdjacencyList {
  const labels = labelsOf(graph);
  const adjacency = new Map<VertexId, Neighbor[]>(graph.vertices.map((v) => [v.id, []]));
  for (const { id, source, target, weight } of graph.edges) {
    const [from, to] = reverse ? [target, source] : [source, target];
    adjacency.get(from)?.push({ vertex: to, edge: id, weight });
    if (!graph.directed) adjacency.get(to)?.push({ vertex: from, edge: id, weight });
  }
  for (const neighbors of adjacency.values()) {
    neighbors.sort((a, b) => compareLabels(labels.get(a.vertex) ?? "", labels.get(b.vertex) ?? ""));
  }
  return adjacency;
}

export function findEdge(graph: Graph, a: VertexId, b: VertexId): Edge | undefined {
  return graph.edges.find(
    (e) =>
      (e.source === a && e.target === b) || (!graph.directed && e.source === b && e.target === a),
  );
}

/** First letter unused as an id or a label, so deleting C and adding a vertex brings C back. */
export function nextLabel(graph: Graph): string | null {
  if (graph.vertices.length >= MAX_VERTICES) return null;
  const used = new Set(graph.vertices.flatMap((v) => [v.id, v.label]));
  return LETTERS.find((letter) => !used.has(letter)) ?? null;
}

export function firstVertexId(graph: Graph): VertexId | null {
  return sortedVertices(graph)[0]?.id ?? null;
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

/** Returns a message when the name cannot be used. */
export function labelProblem(graph: Graph, id: VertexId, label: string): string | null {
  if (label === "") return "A vertex needs a name.";
  if (label.length > MAX_LABEL_LENGTH)
    return `Names can have at most ${MAX_LABEL_LENGTH} characters.`;
  if (graph.vertices.some((v) => v.id !== id && v.label === label))
    return `${label} is already in use.`;
  return null;
}

export function renameVertex(graph: Graph, id: VertexId, label: string): Graph {
  return { ...graph, vertices: graph.vertices.map((v) => (v.id === id ? { ...v, label } : v)) };
}

export function removeVertex(graph: Graph, id: VertexId): Graph {
  return {
    ...graph,
    vertices: graph.vertices.filter((v) => v.id !== id),
    edges: graph.edges.filter((e) => e.source !== id && e.target !== id),
  };
}

export function addEdge(graph: Graph, source: VertexId, target: VertexId, weight = 1): Graph {
  if (source === target || findEdge(graph, source, target)) return graph;
  return { ...graph, edges: [...graph.edges, createEdge(source, target, weight)] };
}

export function setEdgeWeight(graph: Graph, id: EdgeId, weight: number): Graph {
  return { ...graph, edges: graph.edges.map((e) => (e.id === id ? { ...e, weight } : e)) };
}

export function removeEdge(graph: Graph, id: EdgeId): Graph {
  return { ...graph, edges: graph.edges.filter((e) => e.id !== id) };
}

/** Switching to undirected merges reciprocal pairs, keeping the edge created first. */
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
