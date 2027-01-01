import type { Edge, Graph } from "@/types/graph";
import { createEdge, findEdge, MAX_VERTICES } from "./graph";
import { layoutVertices } from "./graph-layout";
import { createRandom, randomInt, shuffle } from "./random";

export interface RandomGraphOptions {
  readonly vertices: number;
  readonly edges: number;
  readonly minWeight: number;
  readonly maxWeight: number;
  readonly seed: number;
  readonly directed: boolean;
  readonly connected: boolean;
  readonly acyclic: boolean;
}

export function maxEdges(vertices: number, directed: boolean, acyclic = false): number {
  return (vertices * (vertices - 1)) / (directed && !acyclic ? 1 : 2);
}

/** Returns a message when the options contradict each other. */
export function graphOptionsProblem(o: RandomGraphOptions): string | null {
  if (!Number.isInteger(o.vertices) || o.vertices < 1 || o.vertices > MAX_VERTICES)
    return `Choose between 1 and ${MAX_VERTICES} vertices.`;
  if (!Number.isInteger(o.edges) || o.edges < 0) return "The number of edges cannot be negative.";
  if (o.acyclic && !o.directed) return "A DAG is directed. Switch to directed edges first.";
  const most = maxEdges(o.vertices, o.directed, o.acyclic);
  if (o.edges > most) return `${o.vertices} vertices allow at most ${most} edges here.`;
  if (o.connected && o.edges < o.vertices - 1)
    return `Connecting ${o.vertices} vertices takes at least ${o.vertices - 1} edges.`;
  if (!o.connected) {
    if (o.vertices < 2) return "A disconnected graph needs at least 2 vertices.";
    const split = maxEdges(o.vertices - 1, o.directed, o.acyclic);
    if (o.edges > split)
      return `With more than ${split} edges, ${o.vertices} vertices could not stay disconnected.`;
  }
  if (o.minWeight > o.maxWeight) return "The minimum weight is larger than the maximum weight.";
  return null;
}

/** Same options, same graph. When connected, every vertex can be reached from A. */
export function createRandomGraph(options: RandomGraphOptions): Graph {
  const problem = graphOptionsProblem(options);
  if (problem) throw new Error(problem);
  const { directed, acyclic, connected } = options;
  const random = createRandom(options.seed);
  const ids = Array.from({ length: options.vertices }, (_, i) => String.fromCharCode(65 + i));
  const edges: Edge[] = [];
  const connect = (from: string, to: string) =>
    edges.push(createEdge(from, to, randomInt(random, options.minWeight, options.maxWeight)));

  // Edges of a DAG always lead to a later letter.
  const pairs: [string, string][] = [];
  // Leaving one vertex isolated keeps a disconnected graph disconnected.
  const isolated = connected ? null : ids[randomInt(random, 1, ids.length - 1)];
  for (const [i, a] of ids.entries()) {
    for (const [j, b] of ids.entries()) {
      if (i !== j && (i < j || (directed && !acyclic)) && a !== isolated && b !== isolated)
        pairs.push([a, b]);
    }
  }
  if (connected) {
    for (let i = 1; i < ids.length; i++)
      connect(ids[randomInt(random, 0, i - 1)] ?? "A", ids[i] ?? "A");
  }
  for (const [a, b] of shuffle(pairs, random)) {
    if (edges.length >= options.edges) break;
    if (!findEdge({ directed, vertices: [], edges }, a, b)) connect(a, b);
  }
  return {
    directed,
    edges,
    vertices: layoutVertices(
      ids.map((id) => ({ id, label: id })),
      edges,
    ),
  };
}
