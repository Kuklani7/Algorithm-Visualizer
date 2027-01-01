import type { Graph, GraphInput } from "@/types/graph";
import { createEdge } from "@/utils/graph";
import {
  BIPARTITE_EXAMPLE,
  buildGraph,
  COMPONENTS_EXAMPLE,
  CYCLE_EXAMPLE,
  DAG_EXAMPLE,
  NEGATIVE_EXAMPLE,
  TRAVERSAL_EXAMPLE,
} from "./default-graph";

export interface GraphTemplate {
  readonly name: string;
  readonly input: GraphInput;
}

const template = (name: string, graph: Graph, target: string | null = null): GraphTemplate => ({
  name,
  input: { graph, source: graph.vertices[0]?.id ?? null, target },
});

function circle(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    const id = String.fromCharCode(65 + i);
    return {
      id,
      label: id,
      x: Math.round(340 + 190 * Math.cos(angle)),
      y: Math.round(230 + 170 * Math.sin(angle)),
    };
  });
}

/** Every pair is connected. Weights differ so that weighted algorithms have something to do. */
function completeGraph(count: number): Graph {
  const vertices = circle(count);
  const edges = vertices.flatMap((a, i) =>
    vertices.slice(i + 1).map((b, j) => createEdge(a.id, b.id, ((i * 5 + j * 3) % 9) + 1)),
  );
  return { directed: false, vertices, edges };
}

function gridGraph(rows: number, columns: number): Graph {
  const name = (r: number, c: number) => String.fromCharCode(65 + r * columns + c);
  const cells = Array.from(
    { length: rows * columns },
    (_, i) => [Math.floor(i / columns), i % columns] as const,
  );
  return {
    directed: false,
    vertices: cells.map(([r, c]) => ({
      id: name(r, c),
      label: name(r, c),
      x: 90 + c * 150,
      y: 90 + r * 130,
    })),
    edges: cells.flatMap(([r, c]) => [
      ...(c + 1 < columns ? [createEdge(name(r, c), name(r, c + 1), ((r + c) % 4) + 1)] : []),
      ...(r + 1 < rows ? [createEdge(name(r, c), name(r + 1, c), ((r * 2 + c) % 5) + 1)] : []),
    ]),
  };
}

export const GRAPH_TEMPLATES: readonly GraphTemplate[] = [
  { name: "Default graph", input: TRAVERSAL_EXAMPLE },
  template(
    "Sparse graph",
    buildGraph(
      false,
      "A 80 230, B 210 110, C 210 350, D 350 110, E 350 350, F 490 230, G 620 120",
      "AB3 AC5 BD2 CE4 DF6 FG1",
    ),
    "G",
  ),
  template(
    "Dense graph",
    {
      ...completeGraph(7),
      edges: completeGraph(7).edges.filter((e) => !["A->D", "B->E", "C->G"].includes(e.id)),
    },
    "E",
  ),
  template("Complete graph", completeGraph(6), "D"),
  { name: "Disconnected graph", input: COMPONENTS_EXAMPLE },
  { name: "Bipartite graph", input: BIPARTITE_EXAMPLE },
  { name: "DAG", input: DAG_EXAMPLE },
  { name: "Graph with a cycle", input: CYCLE_EXAMPLE },
  { name: "Negative weights, no negative cycle", input: NEGATIVE_EXAMPLE },
  template(
    "Reachable negative cycle",
    buildGraph(
      true,
      "A 70 220, B 230 110, C 400 110, D 320 300, E 550 220",
      "AB4 BC1 CD-6 DB2 CE3",
    ),
    "E",
  ),
  template(
    "Multiple shortest paths",
    buildGraph(
      true,
      "A 70 220, B 240 90, C 240 350, D 420 90, E 420 350, F 590 220",
      "AB2 AC2 BD3 BE3 CE3 DF1 EF1",
    ),
    "F",
  ),
  template("Grid graph", gridGraph(3, 4), "L"),
];
