import type { AlgorithmId } from "@/algorithms/catalog";
import type { Figure, Hints, Option } from "../question";

/**
 * One decision of a manual run. Positions never change, so undo only has to go back to the
 * previous one.
 */
export interface Position extends Figure {
  readonly prompt: string;
  /** Null when a number has to be typed. */
  readonly options: readonly Option[] | null;
  /** All valid answers, the one the algorithm in AlgoScope would choose first. Empty at the end. */
  readonly accepts: readonly string[];
  readonly explain: (answer: string) => string;
  readonly reject: (answer: string) => string;
  readonly hints: Hints;
  readonly next: (answer: string) => Position;
  /** Decisions that are certainly done, of all that are certain to come. */
  readonly progress: number;
  readonly result: string | null;
}

export interface Exercise {
  readonly id: AlgorithmId;
  readonly task: string;
  /** The same seed gives the same exercise. */
  readonly start: (seed: number) => Position;
}

/** The end of a run has no decision left. */
export const finished = (figure: Figure, result: string): Position => ({
  ...figure,
  prompt: "The algorithm has finished.",
  options: [],
  accepts: [],
  explain: () => "",
  reject: () => "",
  hints: ["", "", ""],
  next: () => finished(figure, result),
  progress: 1,
  result,
});
