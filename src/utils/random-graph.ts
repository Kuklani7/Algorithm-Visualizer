import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from "d3-force";
import type { Edge, Graph } from "@/types/graph";
import { createEdge, findEdge } from "./graph";

const MIN_VERTICES = 7;
const MAX_RANDOM_VERTICES = 11;
const LAYOUT_TICKS = 300;

/**
 * Random graph in which every vertex is reachable from A: a random spanning tree
 * oriented away from A, plus a few extra edges.
 */
export function createRandomGraph(directed: boolean, random: () => number = Math.random): Graph {
  const pick = (limit: number) => Math.floor(random() * limit);
  const count = MIN_VERTICES + pick(MAX_RANDOM_VERTICES - MIN_VERTICES + 1);
  const ids = Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));

  const edges: Edge[] = [];
  const connect = (from: number, to: number) => {
    const source = ids[from];
    const target = ids[to];
    if (!source || !target || source === target) return;
    // Checked as undirected so random directed graphs stay free of reciprocal pairs.
    if (!findEdge({ directed: false, vertices: [], edges }, source, target)) {
      edges.push(createEdge(source, target));
    }
  };

  for (let i = 1; i < count; i++) connect(pick(i), i);
  const targetEdges = count + 1 + pick(3);
  for (let attempt = 0; edges.length < targetEdges && attempt < 100; attempt++) {
    connect(pick(count), pick(count));
  }

  return { directed, edges, vertices: layout(ids, edges) };
}

function layout(ids: readonly string[], edges: readonly Edge[]) {
  const nodes = ids.map((id) => ({
    id,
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
    .force("charge", forceManyBody().strength(-650))
    .force("collide", forceCollide(48))
    .force("center", forceCenter(350, 220))
    .stop()
    .tick(LAYOUT_TICKS);

  // Canvases are wider than tall, so stretch the layout horizontally.
  return nodes.map(({ id, x = 0, y = 0 }) => ({
    id,
    label: id,
    x: Math.round(350 + (x - 350) * 1.3),
    y: Math.round(y),
  }));
}
