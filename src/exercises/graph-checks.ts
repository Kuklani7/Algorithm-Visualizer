/** Checks of graph answers that accept every valid solution. */
import { bellmanFord, kruskal } from "@/algorithms/graph";
import { silentRecorder } from "@/engine/recorder";
import { right, wrong, type Check } from "@/learning/challenges/types";
import { readList } from "@/learning/question";
import type { Graph, GraphInput, VertexId } from "@/types/graph";
import { formatList } from "@/utils/format";
import { buildAdjacencyList, createEdge, findEdge, labelsOf } from "@/utils/graph";
import { UnionFind } from "@/utils/union-find";
import { PROPERTIES, type Property } from "./schema";

/** Uses the visible names as ids, so that answers and messages can work with names alone. */
export function withNames({ graph, source, target }: GraphInput): GraphInput {
  const labels = labelsOf(graph);
  const name = (id: VertexId) => labels.get(id) ?? id;
  return {
    graph: {
      ...graph,
      vertices: graph.vertices.map((v) => ({ ...v, id: v.label })),
      edges: graph.edges.map((e) => createEdge(name(e.source), name(e.target), e.weight)),
    },
    source: source && name(source),
    target: target && name(target),
  };
}

/** Finds a vertex by name. Case only matters when two names differ in nothing else. */
function findVertex(graph: Graph, text: string): VertexId | undefined {
  const ids = graph.vertices.map((v) => v.id);
  return ids.find((id) => id === text) ?? ids.find((id) => id.toLowerCase() === text.toLowerCase());
}
/** The vertices of an answer, or why it cannot be read. */
export function readVertices(graph: Graph, answer: string): readonly VertexId[] | string {
  const names = readList(answer);
  const found = names.map((name) => findVertex(graph, name));
  const unknown = found.findIndex((v) => v === undefined);
  if (names.length === 0) return "Enter vertex names, separated by commas.";
  if (unknown !== -1) return `${names[unknown]} is not a vertex of this graph.`;
  return found.flatMap((v) => v ?? []);
}

export function topologicalProblem(graph: Graph, order: readonly VertexId[]): string | null {
  const broken = graph.edges.find((e) => order.indexOf(e.source) > order.indexOf(e.target));
  return broken ? `${broken.source} has to come before ${broken.target}.` : null;
}

export function checkPath(input: GraphInput, answer: string): Check {
  const { graph, source, target } = input;
  const route = readVertices(graph, answer);
  if (typeof route === "string") return wrong(route);
  if (route[0] !== source || route.at(-1) !== target)
    return wrong(`The path has to start at ${source} and end at ${target}.`);
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1] ?? "", route[i] ?? ""];
    const edge = findEdge(graph, a, b);
    if (!edge) return wrong(`There is no edge from ${a} to ${b}.`);
    total += edge.weight;
  }
  const best = bellmanFord.run({ graph: input }, silentRecorder).dist.get(target ?? "");
  return total === best
    ? right(`The total weight ${total} is as small as possible.`)
    : wrong(`This path weighs ${total}. A cheaper one exists.`);
}

export function checkSpanningTree(input: GraphInput, answer: string): Check {
  const { graph } = input;
  const { total } = kruskal.run({ graph: input }, silentRecorder);
  const pairs = answer
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const sets = new UnionFind(graph.vertices.map((v) => v.id));
  const used = new Set<string>();
  let weight = 0;
  for (const pair of pairs) {
    const ends = pair.split(/\s*[-–]\s*|\s+/).filter(Boolean);
    const [a, b] = ends.map((name) => findVertex(graph, name));
    const edge = ends.length === 2 && a && b ? findEdge(graph, a, b) : undefined;
    if (!edge) return wrong(`${pair} is not an edge of this graph. Write edges like A-B.`);
    if (used.has(edge.id)) return wrong(`${pair} appears twice.`);
    used.add(edge.id);
    if (!sets.union(edge.source, edge.target)) return wrong(`${pair} closes a cycle.`);
    weight += edge.weight;
  }
  const needed = graph.vertices.length - 1;
  if (pairs.length !== needed)
    return wrong(`A spanning tree of this graph has ${needed} edges. You entered ${pairs.length}.`);
  return weight === total
    ? right(`A spanning tree with the minimum weight ${total}.`)
    : wrong(`This is a spanning tree, but it weighs ${weight}. A lighter one exists.`);
}

function hasCycle(graph: Graph): boolean {
  if (!graph.directed) {
    const sets = new UnionFind(graph.vertices.map((v) => v.id));
    return graph.edges.some((e) => !sets.union(e.source, e.target));
  }
  // Remove vertices without incoming edges until none is left.
  let rest = graph.vertices.map((v) => v.id);
  let edges = graph.edges;
  for (;;) {
    const open = new Set(rest.filter((v) => !edges.some((e) => e.target === v)));
    if (open.size === 0) return rest.length > 0;
    rest = rest.filter((v) => !open.has(v));
    edges = edges.filter((e) => !open.has(e.source));
  }
}
function isConnected(graph: Graph): boolean {
  const sets = new UnionFind(graph.vertices.map((v) => v.id));
  const joined = graph.edges.filter((e) => sets.union(e.source, e.target)).length;
  return joined === graph.vertices.length - 1;
}
function isBipartite(graph: Graph): boolean {
  const neighbors = buildAdjacencyList({ ...graph, directed: false });
  const side = new Map<VertexId, boolean>();
  for (const { id } of graph.vertices) {
    if (side.has(id)) continue;
    side.set(id, true);
    const queue = [id];
    for (const u of queue)
      for (const { vertex } of neighbors.get(u) ?? []) {
        if (side.get(vertex) === side.get(u)) return false;
        if (side.has(vertex)) continue;
        side.set(vertex, !side.get(u));
        queue.push(vertex);
      }
  }
  return true;
}
/** Whether every cheapest path between the endpoints has more edges than necessary. */
function needsDetour({ graph, source, target }: GraphInput): boolean {
  if (!source || !target || source === target) return false;
  // best[k] holds the cheapest weight with exactly k edges. More than n − 1 never help.
  let best = new Map<VertexId, number>([[source, 0]]);
  const costs: number[] = [];
  const arcs = graph.edges.flatMap((e) => [
    [e.source, e.target, e.weight] as const,
    ...(graph.directed ? [] : [[e.target, e.source, e.weight] as const]),
  ]);
  for (let k = 1; k < graph.vertices.length; k++) {
    const next = new Map<VertexId, number>();
    for (const [u, v, w] of arcs) {
      const d = best.get(u);
      if (d !== undefined && d + w < (next.get(v) ?? Infinity)) next.set(v, d + w);
    }
    best = next;
    costs.push(best.get(target) ?? Infinity);
  }
  const cheapest = Math.min(...costs);
  return Number.isFinite(cheapest) && (costs.find(Number.isFinite) ?? 0) > cheapest;
}

export function hasProperty(input: GraphInput, property: Property): boolean {
  const { graph } = input;
  switch (property) {
    case "connected":
      return isConnected(graph);
    case "disconnected":
      return !isConnected(graph);
    case "acyclic":
      return !hasCycle(graph);
    case "cyclic":
      return hasCycle(graph);
    case "bipartite":
      return isBipartite(graph);
    case "not-bipartite":
      return !isBipartite(graph);
    case "negative":
      return graph.edges.some((e) => e.weight < 0);
    case "fewest-not-cheapest":
      return needsDetour(input);
  }
}

export interface GraphRequirements {
  readonly vertices: number | null;
  readonly edges: number | null;
  readonly properties: readonly Property[];
}
export const describeRequirements = ({ vertices, edges, properties }: GraphRequirements) => [
  ...(vertices === null ? [] : [`It has exactly ${vertices} vertices.`]),
  ...(edges === null ? [] : [`It has exactly ${edges} edges.`]),
  ...properties.map((p) => PROPERTIES[p]),
];
export function checkRequirements(input: GraphInput, wanted: GraphRequirements): Check {
  const { graph } = input;
  if (graph.vertices.length === 0) return wrong("The graph is empty.");
  if (wanted.vertices !== null && graph.vertices.length !== wanted.vertices)
    return wrong(
      `The graph needs ${wanted.vertices} vertices. Yours has ${graph.vertices.length}.`,
    );
  if (wanted.edges !== null && graph.edges.length !== wanted.edges)
    return wrong(`The graph needs ${wanted.edges} edges. Yours has ${graph.edges.length}.`);
  const missing = wanted.properties.filter((p) => !hasProperty(input, p));
  return missing.length === 0
    ? right("The graph has all required properties.")
    : wrong(
        `Not fulfilled yet: ${formatList(missing.map((p) => PROPERTIES[p].replace(/\.$/, "").toLowerCase()))}.`,
      );
}
