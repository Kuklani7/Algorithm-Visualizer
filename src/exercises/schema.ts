/**
 * Exercises that someone builds and shares. They are data only: a task names one of the
 * checks that are part of the app, so opening an exercise never runs foreign code.
 */
import { z } from "zod";
import { isAlgorithmId, type AlgorithmId } from "@/algorithms/catalog";

export const EXERCISE_LIMITS = { hints: 5, statements: 8, text: 1200, name: 80 } as const;

const algorithm = z.custom<AlgorithmId>(isAlgorithmId, "Unknown algorithm");
const values = z.record(z.string().max(40), z.unknown());
const text = z.string().max(EXERCISE_LIMITS.text);

export const PROPERTIES = {
  connected: "It is connected.",
  disconnected: "It is not connected.",
  acyclic: "It has no cycle.",
  cyclic: "It has a cycle.",
  bipartite: "It is bipartite.",
  "not-bipartite": "It is not bipartite.",
  negative: "At least one edge has a negative weight.",
  "fewest-not-cheapest":
    "No cheapest path from the start to the target has as few edges as possible.",
} as const;
export type Property = keyof typeof PROPERTIES;
export const PROPERTY_IDS = Object.keys(PROPERTIES) as Property[];

export const GROWTH_OPTIONS = [
  "O(1)",
  "O(log n)",
  "O(√n)",
  "O(n)",
  "O(n log n)",
  "O(n²)",
  "O(n³)",
  "O(2ⁿ)",
  "O(n!)",
] as const;

export const taskSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("traversal"),
    algorithm: z.enum(["bfs", "dfs", "topological-sort"]),
    graph: z.unknown(),
  }),
  z.object({ type: z.literal("path"), graph: z.unknown() }),
  z.object({ type: z.literal("spanning-tree"), graph: z.unknown() }),
  z.object({
    type: z.literal("table"),
    algorithm,
    values,
    hide: z.enum(["half", "last-row", "last-cell"]),
  }),
  z.object({
    type: z.literal("next-operation"),
    algorithm,
    values,
    /** The state that is shown. The question is about the step after it. */
    step: z.number().int().min(0).max(5000),
  }),
  z.object({
    type: z.literal("find-error"),
    statements: z
      .array(z.object({ text: text.min(1), isWrong: z.boolean() }))
      .min(2)
      .max(EXERCISE_LIMITS.statements),
  }),
  z.object({
    type: z.literal("counterexample"),
    problem: z.string().max(60),
    strategy: z.string().max(60),
  }),
  z.object({
    type: z.literal("complexity"),
    code: z.string().max(2000),
    correct: z.enum(GROWTH_OPTIONS),
  }),
  z.object({
    type: z.literal("construct"),
    directed: z.boolean(),
    vertices: z.number().int().min(1).max(12).nullable(),
    edges: z.number().int().min(0).max(40).nullable(),
    properties: z.array(z.enum(PROPERTY_IDS)).max(8),
    /** Shows that the task can be solved. */
    example: z.unknown(),
  }),
]);
export type Task = z.infer<typeof taskSchema>;
export type TaskType = Task["type"];
export type TaskOf<T extends TaskType> = Extract<Task, { type: T }>;

export const exerciseSchema = z.object({
  id: z.string().min(1).max(60),
  title: z.string().trim().min(1).max(EXERCISE_LIMITS.name),
  description: text,
  objective: z.string().max(300),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  hints: z.array(z.string().trim().min(1).max(500)).max(EXERCISE_LIMITS.hints),
  /** Shown after the exercise has been solved or revealed. */
  explanation: text,
  allowSolution: z.boolean(),
  task: taskSchema,
});
export type CustomExercise = z.infer<typeof exerciseSchema>;

export const TASK_TYPES: Readonly<
  Record<TaskType, { readonly name: string; readonly help: string }>
> = {
  traversal: {
    name: "Predict a traversal order",
    help: "Every order that the algorithm could produce is accepted.",
  },
  path: { name: "Find a shortest path", help: "Every path with the smallest weight is accepted." },
  "spanning-tree": {
    name: "Construct a minimum spanning tree",
    help: "Every spanning tree with the minimum weight is accepted.",
  },
  table: {
    name: "Complete a dynamic programming table",
    help: "Some cells of the finished table are left empty.",
  },
  "next-operation": {
    name: "Select the next operation",
    help: "Shows the state at one step and asks what happens next.",
  },
  "find-error": {
    name: "Find the mistake",
    help: "You write statements about an execution, and one or more of them are wrong.",
  },
  counterexample: {
    name: "Construct a counterexample",
    help: "The input has to make a flawed strategy fail. It is checked by running both.",
  },
  complexity: {
    name: "Determine a running time",
    help: "You show pseudocode, and the answer is an order of growth.",
  },
  construct: {
    name: "Build a graph with given properties",
    help: "Every graph that has the properties is accepted.",
  },
};
export const TASK_TYPE_IDS = Object.keys(TASK_TYPES) as TaskType[];
