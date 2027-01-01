import type { Edge, GraphInput, Vertex } from "@/types/graph";
import { findEdge, MAX_LABEL_LENGTH, MAX_VERTICES, MAX_WEIGHT } from "./graph";

export function exportGraph(input: GraphInput): string {
  return JSON.stringify({ format: "algoscope-graph", version: 1, ...input }, null, 2);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads an exported graph. Throws an Error with a readable message when it is invalid. */
export function importGraph(json: string): GraphInput {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("This is not valid JSON.");
  }
  const graph = isRecord(data) ? data.graph : null;
  if (!isRecord(data) || !isRecord(graph))
    throw new Error('Expected an object with a "graph" property.');
  if (!Array.isArray(graph.vertices) || !Array.isArray(graph.edges)) {
    throw new Error('The graph needs "vertices" and "edges" lists.');
  }
  if (typeof graph.directed !== "boolean") throw new Error('"directed" must be true or false.');
  if (graph.vertices.length > MAX_VERTICES)
    throw new Error(`Graphs are limited to ${MAX_VERTICES} vertices.`);

  const vertices: Vertex[] = [];
  for (const v of graph.vertices as unknown[]) {
    if (
      !isRecord(v) ||
      typeof v.id !== "string" ||
      typeof v.label !== "string" ||
      typeof v.x !== "number" ||
      typeof v.y !== "number" ||
      !Number.isFinite(v.x) ||
      !Number.isFinite(v.y)
    ) {
      throw new Error("Every vertex needs a text id and label, and numeric x and y.");
    }
    const { id, label, x, y } = v;
    if (id === "" || label === "" || label.length > MAX_LABEL_LENGTH) {
      throw new Error(`Vertex names must have 1 to ${MAX_LABEL_LENGTH} characters.`);
    }
    if (vertices.some((other) => other.id === id || other.label === label)) {
      throw new Error(`Vertex ${label} appears more than once.`);
    }
    vertices.push({ id, label, x, y });
  }

  const edges: Edge[] = [];
  const exists = (id: unknown): id is string => vertices.some((v) => v.id === id);
  for (const e of graph.edges as unknown[]) {
    if (!isRecord(e) || !exists(e.source) || !exists(e.target)) {
      throw new Error("Every edge must connect two vertices of the graph.");
    }
    const { source, target, weight = 1 } = e;
    if (source === target) throw new Error("Edges from a vertex to itself are not supported.");
    if (typeof weight !== "number" || !Number.isInteger(weight) || Math.abs(weight) > MAX_WEIGHT) {
      throw new Error(
        `Edge weights must be whole numbers between -${MAX_WEIGHT} and ${MAX_WEIGHT}.`,
      );
    }
    if (findEdge({ directed: graph.directed, vertices, edges }, source, target)) {
      throw new Error("The graph contains a duplicate edge.");
    }
    edges.push({ id: `${source}->${target}`, source, target, weight });
  }
  return {
    graph: { directed: graph.directed, vertices, edges },
    source: exists(data.source) ? data.source : (vertices[0]?.id ?? null),
    target: exists(data.target) ? data.target : null,
  };
}
