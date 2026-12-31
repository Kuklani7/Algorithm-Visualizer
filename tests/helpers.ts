import type { ExecutionHistory } from "@/engine/history";
import type { ExecutionStep } from "@/types/execution";
import type { Graph } from "@/types/graph";
import { createEdge } from "@/utils/graph";

/** `makeGraph("ABC", ["AB", "BC"])` */
export function makeGraph(vertices: string, edges: string[] = [], directed = false): Graph {
  return {
    directed,
    vertices: [...vertices].map((id, i) => ({ id, label: id, x: i * 10, y: 0 })),
    edges: edges.map((e) => createEdge(e.charAt(0), e.charAt(1))),
  };
}

export function allSteps(history: ExecutionHistory): ExecutionStep[] {
  return Array.from({ length: history.length }, (_, i) => {
    const step = history.at(i);
    if (!step) throw new Error(`Missing step ${i}`);
    return step;
  });
}

export function lastStep(history: ExecutionHistory): ExecutionStep {
  const step = history.at(history.length - 1);
  if (!step) throw new Error("Empty history");
  return step;
}

export function treeEdges(step: ExecutionStep): string[] {
  return Object.keys(step.edgeStatus)
    .filter((id) => step.edgeStatus[id] === "tree")
    .sort();
}
