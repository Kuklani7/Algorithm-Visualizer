import type { Graph } from "@/types/graph";
import { createEdge } from "@/utils/graph";

/** From A: BFS visits A B C D E F G H, DFS visits A B E F C G D H. */
export const DEFAULT_GRAPH: Graph = {
  directed: false,
  vertices: [
    { id: "A", label: "A", x: 70, y: 235 },
    { id: "B", label: "B", x: 225, y: 100 },
    { id: "C", label: "C", x: 260, y: 245 },
    { id: "D", label: "D", x: 215, y: 385 },
    { id: "E", label: "E", x: 420, y: 60 },
    { id: "F", label: "F", x: 455, y: 185 },
    { id: "G", label: "G", x: 430, y: 355 },
    { id: "H", label: "H", x: 610, y: 270 },
  ],
  edges: [
    createEdge("A", "B"),
    createEdge("A", "C"),
    createEdge("A", "D"),
    createEdge("B", "E"),
    createEdge("B", "F"),
    createEdge("C", "F"),
    createEdge("C", "G"),
    createEdge("D", "G"),
    createEdge("F", "H"),
    createEdge("G", "H"),
  ],
};

export const DEFAULT_START = "A";
