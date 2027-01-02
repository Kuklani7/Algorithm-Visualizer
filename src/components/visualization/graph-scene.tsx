import type { SVGProps } from "react";
import type { Edge, GraphInput, Selection, Vertex } from "@/types/graph";
import type { GraphView } from "@/types/view";
import { labelsOf } from "@/utils/graph";
import { EdgeShape, WeightLabel } from "./edge-shape";
import { edgeGeometry, placeLabels } from "@/utils/graph-geometry";
import { VertexShape } from "./vertex-shape";

interface GraphSceneProps {
  input: GraphInput;
  /** Without a view, the graph is drawn as it is, for example while its input is invalid. */
  view: GraphView | null;
  showWeights?: boolean;
  showSource?: boolean;
  showTarget?: boolean;
  selection?: Selection | null;
  vertexProps?: (vertex: Vertex) => SVGProps<SVGGElement>;
  edgeProps?: (edge: Edge) => SVGProps<SVGGElement>;
}

/** Draws a graph at one execution step. Purely presentational and algorithm-agnostic. */
export function GraphScene({
  input: { graph, source, target },
  view,
  showWeights = false,
  showSource = false,
  showTarget = false,
  selection,
  vertexProps,
  edgeProps,
}: GraphSceneProps) {
  const byId = new Map(graph.vertices.map((v) => [v.id, v]));
  const labels = labelsOf(graph);
  const edgeIds = new Set(graph.edges.map((e) => e.id));

  const edges = graph.edges.flatMap((edge) => {
    const [a, b] = view?.reversed ? [edge.target, edge.source] : [edge.source, edge.target];
    const from = byId.get(a);
    const to = byId.get(b);
    if (!from || !to) return [];
    const geometry = edgeGeometry(from, to, {
      directed: graph.directed,
      curved: graph.directed && edgeIds.has(`${edge.target}->${edge.source}`),
    });
    const name = `${labels.get(a)} ${graph.directed ? "to" : "–"} ${labels.get(b)}`;
    return [{ edge, geometry, name, tone: view?.edges[edge.id] ?? ("idle" as const) }];
  });
  const labelPoints = showWeights
    ? placeLabels(
        edges.map((e) => e.geometry),
        graph.vertices,
      )
    : [];

  return (
    <>
      {edges.map(({ edge, geometry, name, tone }) => (
        <EdgeShape
          key={edge.id}
          edge={edge}
          name={
            showWeights
              ? `${name}, ${view?.edgeLabels ? `flow ${view.edgeLabels[edge.id]}` : `weight ${edge.weight}`}`
              : name
          }
          geometry={geometry}
          tone={tone}
          isSelected={selection?.kind === "edge" && selection.id === edge.id}
          {...edgeProps?.(edge)}
        />
      ))}
      {edges.map(({ edge, tone }, i) => {
        const at = labelPoints[i];
        const label = view?.edgeLabels?.[edge.id] ?? edge.weight;
        return at && <WeightLabel key={edge.id} at={at} label={label} tone={tone} />;
      })}
      {graph.vertices.map((vertex) => {
        const roles = [
          showSource && vertex.id === source && "Start",
          showTarget && vertex.id === target && "Target",
        ].filter(Boolean);
        return (
          <VertexShape
            key={vertex.id}
            vertex={vertex}
            tone={view?.vertices[vertex.id]?.tone ?? "idle"}
            note={view?.vertices[vertex.id]?.note}
            endpoint={roles.join(" + ")}
            isSelected={selection?.kind === "vertex" && selection.id === vertex.id}
            {...vertexProps?.(vertex)}
          />
        );
      })}
    </>
  );
}
