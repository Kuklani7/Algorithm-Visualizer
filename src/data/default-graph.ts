import type { Edge, Graph, GraphInput, Vertex } from "@/types/graph";
import { createEdge } from "@/utils/graph";

/** `buildGraph(false, "A 70 235, B 225 100", "AB4 BC-2")`. Weights default to 1. */
export function buildGraph(directed: boolean, vertices: string, edges: string): Graph {
  return {
    directed,
    vertices: vertices
      .split(",")
      .map((v) => v.trim().split(" "))
      .map(([id = "", x, y]): Vertex => ({ id, label: id, x: Number(x), y: Number(y) })),
    edges: edges
      .split(" ")
      .filter(Boolean)
      .map((e): Edge =>
        createEdge(e.charAt(0), e.charAt(1), e.length > 2 ? Number(e.slice(2)) : 1),
      ),
  };
}

const EIGHT =
  "A 70 235, B 225 100, C 260 245, D 215 385, E 420 60, F 455 185, G 430 355, H 610 270";
const input = (graph: Graph, target: string | null = null): GraphInput => ({
  graph,
  source: "A",
  target,
});

/** From A: BFS visits A B C D E F G H, DFS visits A B E F C G D H. */
export const DEFAULT_GRAPH = buildGraph(false, EIGHT, "AB AC AD BE BF CF CG DG FH GH");
export const DEFAULT_START = "A";
export const TRAVERSAL_EXAMPLE = input(DEFAULT_GRAPH);
export const ENDPOINT_EXAMPLE = input(DEFAULT_GRAPH, "H");

/** Several tentative distances improve more than once before they become final. */
export const SHORTEST_PATH_EXAMPLE = input(
  buildGraph(
    true,
    "A 60 220, B 220 90, C 220 350, D 390 90, E 390 350, F 560 220",
    "AB7 AC2 CB3 BD2 CD8 CE6 DE1 DF6 EF2",
  ),
  "F",
);
export const ZERO_ONE_EXAMPLE = input(
  buildGraph(false, EIGHT, "AB1 AC0 AD1 BE0 BF1 CF1 CG0 DG1 FH0 GH1"),
  "H",
);
export const NEGATIVE_EXAMPLE = input(
  buildGraph(
    true,
    "A 60 220, B 220 90, C 220 350, D 400 90, E 400 350, F 570 220",
    "AB6 AC4 CB-3 BD2 CE5 DE-1 EF3 DF7",
  ),
  "F",
);
export const ALL_PAIRS_EXAMPLE = input(
  buildGraph(true, "A 100 100, B 420 100, C 420 340, D 100 340", "AB3 AC8 BC-2 CD2 DB4 DA1"),
);
export const SPANNING_TREE_EXAMPLE = input(
  buildGraph(
    false,
    "A 60 220, B 210 80, C 210 360, D 330 220, E 470 80, F 470 360, G 610 220",
    "AB4 AC3 BC5 BD2 CD6 BE7 DE3 DF8 CF9 EG5 FG1 EF6",
  ),
);
export const COMPONENTS_EXAMPLE = input(
  buildGraph(
    false,
    "A 80 120, B 220 70, C 190 220, D 380 80, E 520 140, F 400 240, G 120 360, H 270 380, I 520 360",
    "AB BC AC DE EF GH",
  ),
);
export const BIPARTITE_EXAMPLE = input(
  buildGraph(
    false,
    "A 90 90, B 330 90, C 90 230, D 330 230, E 90 370, F 330 370, G 520 230",
    "AB AD CB CF ED EF GB GF",
  ),
);
export const CYCLE_EXAMPLE = input(
  buildGraph(
    true,
    "A 80 200, B 230 90, C 400 90, D 480 240, E 300 330, F 140 370",
    "AB BC CD DE EB AF FE",
  ),
);
export const DAG_EXAMPLE = input(
  buildGraph(
    true,
    "A 70 110, B 70 320, C 240 110, D 240 320, E 420 60, F 420 215, G 420 370, H 600 215",
    "AC AD BD CE CF DF DG EH FH GH",
  ),
);
/** The first path A, B, D, F blocks a better one, so a later path has to send flow back from D to B. */
export const FLOW_EXAMPLE = input(
  buildGraph(
    true,
    "A 60 215, B 220 90, C 220 340, D 420 90, E 420 340, F 580 215",
    "AB4 AC8 BD4 BE6 CD5 CE2 DF4 EF7",
  ),
  "F",
);
export const DAG_PATH_EXAMPLE = input(
  buildGraph(
    true,
    "A 60 215, B 200 90, C 200 340, D 350 215, E 490 90, F 490 340, G 620 215",
    "AB3 AC6 BC2 BD7 CD-1 CF4 DE2 DF1 EG3 FG6",
  ),
  "G",
);
export const MATCHING_EXAMPLE = input(
  buildGraph(
    false,
    "A 150 70, B 150 180, C 150 290, D 150 400, E 460 70, F 460 180, G 460 290, H 460 400",
    "AE AF BE CF CG DG DH",
  ),
);
export const STRONG_EXAMPLE = input(
  buildGraph(
    true,
    "A 80 110, B 240 60, C 210 210, D 390 90, E 550 150, F 400 260, G 240 370, H 540 370",
    "AB BC CA BD DE EF FD CG GH HG FH",
  ),
);
