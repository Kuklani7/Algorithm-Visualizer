import type { Graph, VertexId } from "@/types/graph";
import { buildAdjacencyList, type AdjacencyList } from "./graph";
import { UnionFind } from "./union-find";

export interface GraphInfo {
  readonly vertices: number;
  readonly edges: number;
  /** Share of all possible edges that exist, 0 to 1. */
  readonly density: number;
  readonly hasWeights: boolean;
  readonly hasNegativeEdge: boolean;
  /** Weakly connected components. */
  readonly components: number;
  readonly stronglyConnected: boolean | null;
  readonly hasCycle: boolean;
}

function reachesAll(adjacency: AdjacencyList, start: VertexId): boolean {
  const seen = new Set([start]);
  const stack = [start];
  for (let u = stack.pop(); u !== undefined; u = stack.pop()) {
    for (const { vertex } of adjacency.get(u) ?? []) {
      if (!seen.has(vertex)) {
        seen.add(vertex);
        stack.push(vertex);
      }
    }
  }
  return seen.size === adjacency.size;
}

/** Repeatedly removing vertices without incoming edges empties exactly the acyclic graphs. */
function hasDirectedCycle(graph: Graph): boolean {
  const incoming = new Map(graph.vertices.map((v) => [v.id, 0]));
  for (const e of graph.edges) incoming.set(e.target, (incoming.get(e.target) ?? 0) + 1);
  const ready = [...incoming].filter(([, n]) => n === 0).map(([id]) => id);
  let removed = 0;
  for (let u = ready.pop(); u !== undefined; u = ready.pop()) {
    removed++;
    for (const e of graph.edges) {
      if (e.source !== u) continue;
      const left = (incoming.get(e.target) ?? 0) - 1;
      incoming.set(e.target, left);
      if (left === 0) ready.push(e.target);
    }
  }
  return removed < graph.vertices.length;
}

export function describeGraph(graph: Graph): GraphInfo {
  const n = graph.vertices.length;
  const m = graph.edges.length;
  const possible = (n * (n - 1)) / (graph.directed ? 1 : 2);
  const sets = new UnionFind(graph.vertices.map((v) => v.id));
  let components = n;
  for (const e of graph.edges) if (sets.union(e.source, e.target)) components--;
  const start = graph.vertices[0]?.id;

  return {
    vertices: n,
    edges: m,
    density: possible === 0 ? 0 : m / possible,
    hasWeights: graph.edges.some((e) => e.weight !== 1),
    hasNegativeEdge: graph.edges.some((e) => e.weight < 0),
    components,
    stronglyConnected:
      graph.directed && start
        ? reachesAll(buildAdjacencyList(graph), start) &&
          reachesAll(buildAdjacencyList(graph, true), start)
        : null,
    // An undirected forest has exactly n − components edges.
    hasCycle: graph.directed ? hasDirectedCycle(graph) : m > n - components,
  };
}
