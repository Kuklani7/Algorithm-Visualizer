import type { Recorder } from "@/engine/recorder";
import type { Issue } from "@/types/algorithm";
import type { EdgeId, GraphInput, VertexId } from "@/types/graph";
import type { GraphField } from "@/types/input";
import type { StepInput } from "@/types/step";
import type { GraphView, SequenceView, TableView, Tone, View } from "@/types/view";
import {
  buildAdjacencyList,
  labelsOf,
  setDirected,
  sortedVertices,
  type AdjacencyList,
} from "@/utils/graph";

export type StepDetails = Omit<StepInput, "views"> & {
  readonly views?: readonly View[];
  /** Drawn as the edge under examination for this step only. */
  readonly active?: EdgeId;
  readonly reversed?: boolean;
  readonly edgeLabels?: GraphView["edgeLabels"];
};

/** Vertex and edge highlighting shared by all graph algorithms. */
export class GraphTrace {
  readonly adjacency: AdjacencyList;
  /** Vertex ids in alphabetical order of their labels. */
  readonly ids: readonly VertexId[];
  readonly #labels: ReadonlyMap<VertexId, string>;
  readonly #tones = new Map<VertexId, Tone>();
  readonly #notes = new Map<VertexId, string>();
  readonly #edges = new Map<EdgeId, Tone>();
  readonly #recorder: Recorder;

  constructor({ graph }: GraphInput, recorder: Recorder) {
    this.adjacency = buildAdjacencyList(graph);
    this.ids = sortedVertices(graph).map((v) => v.id);
    this.#labels = labelsOf(graph);
    this.#recorder = recorder;
    for (const { id } of graph.edges) this.#edges.set(id, "idle");
  }

  name = (id: VertexId | null | undefined): string => (id ? (this.#labels.get(id) ?? id) : "–");
  names = (ids: Iterable<VertexId>): string[] => [...ids].map(this.name);

  neighbors(id: VertexId) {
    return this.adjacency.get(id) ?? [];
  }

  paint(id: VertexId, tone: Tone): void {
    this.#tones.set(id, tone);
  }
  note(id: VertexId, note: string): void {
    this.#notes.set(id, note);
  }
  paintEdge(id: EdgeId, tone: Tone): void {
    this.#edges.set(id, tone);
  }

  step({ views = [], active, reversed, edgeLabels, ...details }: StepDetails): void {
    this.#recorder.step(() => ({
      ...details,
      views: [{ ...this.view(active, reversed), ...(edgeLabels && { edgeLabels }) }, ...views],
    }));
  }

  view(active?: EdgeId, reversed = false): GraphView {
    const edges = Object.fromEntries(this.#edges);
    if (active) edges[active] = "compare";
    return {
      kind: "graph",
      title: "Graph",
      slot: "stage",
      reversed,
      edges,
      vertices: Object.fromEntries(
        this.ids.map((id) => {
          const note = this.#notes.get(id);
          const tone = this.#tones.get(id) ?? "idle";
          return [id, note === undefined ? { tone } : { tone, note }];
        }),
      ),
    };
  }

  /** A queue, stack or order made of vertices, colored like the graph. */
  sequence(title: string, ids: Iterable<VertexId>, hint?: string): SequenceView {
    return {
      kind: "sequence",
      title,
      ...(hint && { hint }),
      items: [...ids].map((id, i) => ({
        id: `${id}-${i}`,
        label: this.name(id),
        tone: this.#tones.get(id) ?? "idle",
      })),
    };
  }

  /** One column per vertex, one row per property. */
  table(title: string, rows: Readonly<Record<string, (id: VertexId) => string | null>>): TableView {
    return {
      kind: "table",
      title,
      corner: "Vertex",
      columns: this.names(this.ids),
      rows: Object.entries(rows).map(([label, value]) => ({
        label,
        cells: this.ids.map((id) => {
          const tone = this.#tones.get(id);
          return tone === "current" ? { value: value(id), tone } : { value: value(id) };
        }),
      })),
    };
  }

  /** Highlights a path and returns its labels joined with arrows. */
  showPath(path: readonly VertexId[]): string {
    path.forEach((id, i) => {
      this.paint(id, "path");
      const next = path[i + 1];
      const edge = next && this.neighbors(id).find((n) => n.vertex === next);
      if (edge) this.paintEdge(edge.edge, "path");
    });
    return this.names(path).join(" → ");
  }
}

export function graphField(
  value: GraphInput,
  options: Partial<Omit<GraphField, "type" | "default" | "label">> = {},
): GraphField {
  return {
    type: "graph",
    label: "Graph",
    default: value,
    weighted: false,
    needsSource: false,
    needsTarget: false,
    maxVertices: 16,
    ...options,
  };
}

export const EMPTY_GRAPH_ISSUE: Issue = {
  message: "The graph is empty. Add a vertex to run this algorithm.",
};

/** Issue when the graph is directed but must not be, or the other way round. */
export function directionIssue(
  input: GraphInput,
  directed: boolean,
  message: string,
  suggestions: Issue["suggestions"],
): Issue | null {
  if (input.graph.directed === directed) return null;
  return {
    message,
    suggestions: suggestions ?? [],
    fixes: [
      {
        label: directed ? "Make edges directed" : "Make edges undirected",
        patch: { graph: { ...input, graph: setDirected(input.graph, directed) } },
      },
    ],
  };
}

/** Follows predecessor links back to the source. Stops if a link repeats. */
export function tracePath(
  previous: ReadonlyMap<VertexId, VertexId>,
  source: VertexId,
  target: VertexId,
): VertexId[] | null {
  const path = [target];
  const seen = new Set(path);
  for (let at = target; at !== source;) {
    const before = previous.get(at);
    if (before === undefined || seen.has(before)) return null;
    seen.add(before);
    path.push(before);
    at = before;
  }
  return path.reverse();
}

export const formatDistance = (d: number | undefined): string =>
  d === undefined || d === Infinity ? "∞" : d === -Infinity ? "−∞" : String(d);
