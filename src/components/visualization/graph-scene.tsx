import type { SVGProps } from "react";
import type { ExecutionStep } from "@/types/execution";
import type { Edge, Graph, Selection, Vertex, VertexId } from "@/types/graph";
import { EdgeShape } from "./edge-shape";
import { edgeGeometry } from "./geometry";
import { VertexShape } from "./vertex-shape";

interface GraphSceneProps {
  graph: Graph;
  step: ExecutionStep | null;
  startId: VertexId | null;
  selection?: Selection | null;
  vertexProps?: (vertex: Vertex) => SVGProps<SVGGElement>;
  edgeProps?: (edge: Edge) => SVGProps<SVGGElement>;
}

/** Draws a graph at one execution step. Purely presentational and algorithm-agnostic. */
export function GraphScene({
  graph,
  step,
  startId,
  selection,
  vertexProps,
  edgeProps,
}: GraphSceneProps) {
  const byId = new Map(graph.vertices.map((v) => [v.id, v]));
  const edgeIds = new Set(graph.edges.map((e) => e.id));

  return (
    <>
      {graph.edges.map((edge) => {
        const from = byId.get(edge.source);
        const to = byId.get(edge.target);
        if (!from || !to) return null;
        return (
          <EdgeShape
            key={edge.id}
            edge={edge}
            directed={graph.directed}
            status={step?.edgeStatus[edge.id] ?? "inactive"}
            isSelected={selection?.kind === "edge" && selection.id === edge.id}
            geometry={edgeGeometry(from, to, {
              directed: graph.directed,
              curved: graph.directed && edgeIds.has(`${edge.target}->${edge.source}`),
            })}
            {...edgeProps?.(edge)}
          />
        );
      })}
      {graph.vertices.map((vertex) => (
        <VertexShape
          key={vertex.id}
          vertex={vertex}
          status={step?.vertexStatus[vertex.id] ?? "unvisited"}
          annotation={step?.annotations[vertex.id]}
          isStart={vertex.id === startId}
          isSelected={selection?.kind === "vertex" && selection.id === vertex.id}
          {...vertexProps?.(vertex)}
        />
      ))}
    </>
  );
}
