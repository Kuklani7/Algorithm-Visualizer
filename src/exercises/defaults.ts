/** Exercises to start from. Every one of them can be used as it is. */
import { graphField } from "@/algorithms/shared/graph-trace";
import {
  DAG_EXAMPLE,
  SPANNING_TREE_EXAMPLE,
  TRAVERSAL_EXAMPLE,
  buildGraph,
} from "@/data/default-graph";
import type { GraphInput } from "@/types/graph";
import type { GraphField } from "@/types/input";
import type { CustomExercise, Task, TaskOf, TaskType } from "./schema";

const PATH_GRAPH: GraphInput = {
  graph: buildGraph(
    false,
    "A 60 220, B 220 90, C 220 350, D 390 90, E 390 350, F 560 220",
    "AB4 AC2 BC1 BD5 CE8 DE2 DF6 EF3",
  ),
  source: "A",
  target: "F",
};
const FIVE: GraphInput = {
  graph: buildGraph(
    false,
    "A 300 60, B 440 160, C 390 320, D 210 320, E 160 160",
    "AB BC CD DE AE",
  ),
  source: "A",
  target: null,
};

/** What the graph editor of a task needs. The prepared exercise checks the rest. */
export function taskGraphField(task: Task): GraphField {
  const needsTarget =
    task.type === "path" ||
    (task.type === "construct" && task.properties.includes("fewest-not-cheapest"));
  return graphField(FIVE, {
    weighted: task.type !== "traversal",
    needsSource:
      needsTarget || (task.type === "traversal" && task.algorithm !== "topological-sort"),
    needsTarget,
  });
}
export const traversalTask = (algorithm: TaskOf<"traversal">["algorithm"]): Task => ({
  type: "traversal",
  algorithm,
  graph: algorithm === "topological-sort" ? DAG_EXAMPLE : TRAVERSAL_EXAMPLE,
});

export function defaultTask(type: TaskType): Task {
  switch (type) {
    case "traversal":
      return traversalTask("bfs");
    case "path":
      return { type, graph: PATH_GRAPH };
    case "spanning-tree":
      return { type, graph: SPANNING_TREE_EXAMPLE };
    case "table":
      return { type, algorithm: "longest-common-subsequence", values: {}, hide: "last-row" };
    case "next-operation":
      return { type, algorithm: "insertion-sort", values: {}, step: 3 };
    case "find-error":
      return {
        type,
        statements: [
          { text: "Breadth-first search uses a queue.", isWrong: false },
          { text: "It finds paths with the fewest edges.", isWrong: false },
          { text: "It finds the cheapest paths in every weighted graph.", isWrong: true },
        ],
      };
    case "counterexample":
      return { type, problem: "coins", strategy: "largest" };
    case "complexity":
      return {
        type,
        code: "for i from 1 to n\n  j = 1\n  while j < n\n    j = 2 * j",
        correct: "O(n log n)",
      };
    case "construct":
      return {
        type,
        directed: false,
        vertices: 5,
        edges: 5,
        properties: ["connected", "cyclic"],
        example: FIVE,
      };
  }
}

export const newExercise = (): CustomExercise => ({
  id: "new",
  title: "New exercise",
  description: "",
  objective: "",
  difficulty: "Beginner",
  hints: [],
  explanation: "",
  allowSolution: true,
  task: defaultTask("traversal"),
});
