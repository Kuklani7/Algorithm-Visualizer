import fc from "fast-check";
import type { ExecutionHistory } from "@/engine/history";
import type { Graph, GraphInput } from "@/types/graph";
import type { Step } from "@/types/step";
import type { GraphView, Tone, View, ViewKind } from "@/types/view";
import { createEdge, findEdge } from "@/utils/graph";

/** `makeGraph("ABC", "AB4 BC-2")`. Weights default to 1. */
export function makeGraph(vertices: string, edges = "", directed = false): Graph {
  return {
    directed,
    vertices: [...vertices].map((id, i) => ({ id, label: id, x: i * 10, y: 0 })),
    edges: edges
      .split(" ")
      .filter(Boolean)
      .map((e) => createEdge(e.charAt(0), e.charAt(1), e.length > 2 ? Number(e.slice(2)) : 1)),
  };
}

export function graphInput(graph: Graph, source = "A", target: string | null = null): GraphInput {
  return { graph, source, target };
}

/** Arbitrary graphs with 1 to `maxVertices` vertices, not necessarily connected. */
export function arbitraryGraph(options: {
  directed: boolean;
  min: number;
  max: number;
  maxVertices?: number;
}) {
  return fc.integer({ min: 1, max: options.maxVertices ?? 7 }).chain((n) => {
    const ids = "ABCDEFGHIJ".slice(0, n);
    const vertex = fc.constantFrom(...ids);
    return fc
      .array(fc.tuple(vertex, vertex, fc.integer({ min: options.min, max: options.max })), {
        maxLength: n * 3,
      })
      .map((edges) => {
        const graph = makeGraph(ids, "", options.directed);
        const kept = edges.reduce<Graph["edges"]>(
          (list, [a, b, w]) =>
            a === b || findEdge({ ...graph, edges: list }, a, b)
              ? list
              : [...list, createEdge(a, b, w)],
          [],
        );
        return graphInput({ ...graph, edges: kept }, "A", ids.at(-1));
      });
  });
}

export function allSteps(history: ExecutionHistory): Step[] {
  return Array.from({ length: history.length }, (_, i) => {
    const step = history.at(i);
    if (!step) throw new Error(`Missing step ${i}`);
    return step;
  });
}

export function lastStep(history: ExecutionHistory): Step {
  const step = history.at(history.length - 1);
  if (!step) throw new Error("Empty history");
  return step;
}

export function findView<K extends ViewKind>(
  step: Step,
  kind: K,
  title?: string,
): Extract<View, { kind: K }> {
  const view = step.views.find(
    (v): v is Extract<View, { kind: K }> =>
      v.kind === kind && (title === undefined || v.title === title),
  );
  if (!view) throw new Error(`No ${kind} view ${title ?? ""}`);
  return view;
}

export function tonesOf(view: GraphView): Record<string, Tone> {
  return Object.fromEntries(Object.entries(view.vertices).map(([id, v]) => [id, v.tone]));
}

export function edgesWithTone(view: GraphView, tone: Tone): string[] {
  return Object.keys(view.edges)
    .filter((id) => view.edges[id] === tone)
    .sort();
}
