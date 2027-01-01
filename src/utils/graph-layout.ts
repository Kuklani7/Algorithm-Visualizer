import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from "d3-force";
import type { Edge, Graph, Vertex, VertexId } from "@/types/graph";

const CENTER = { x: 350, y: 220 };
const TICKS = 300;

/** Deterministic force layout: d3-force starts from fixed positions, not random ones. */
export function layoutVertices(
  vertices: readonly { id: VertexId; label: string }[],
  edges: readonly Edge[],
): Vertex[] {
  const nodes = vertices.map(({ id, label }) => ({
    id,
    label,
    x: undefined as number | undefined,
    y: undefined as number | undefined,
  }));
  forceSimulation(nodes)
    .force(
      "link",
      forceLink<(typeof nodes)[number], { source: string; target: string }>(
        edges.map(({ source, target }) => ({ source, target })),
      )
        .id((node) => node.id)
        .distance(115),
    )
    .force("charge", forceManyBody().strength(-650).distanceMax(420))
    .force("collide", forceCollide(48))
    .force("center", forceCenter(CENTER.x, CENTER.y))
    .stop()
    .tick(TICKS);
  // Canvases are wider than tall, so stretch the layout horizontally.
  return nodes.map(({ id, label, x = 0, y = 0 }) => ({
    id,
    label,
    x: Math.round(CENTER.x + (x - CENTER.x) * 1.3),
    y: Math.round(y),
  }));
}

export function autoLayout(graph: Graph): Graph {
  return { ...graph, vertices: layoutVertices(graph.vertices, graph.edges) };
}
