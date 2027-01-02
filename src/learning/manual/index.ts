import { GRAPH_EXERCISES } from "./graph-exercises";
import { OTHER_EXERCISES } from "./other-exercises";

export const EXERCISES = [...GRAPH_EXERCISES, ...OTHER_EXERCISES];
export const getExercise = (id: string | null) => EXERCISES.find((e) => e.id === id);
export * from "./session";
export type { Exercise, Position } from "./types";
