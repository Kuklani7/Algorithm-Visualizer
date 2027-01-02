import type { Recorder } from "@/engine/recorder";
import type { Fields, Values, ValuesOf } from "./input";
import type { Tone, ViewKind } from "./view";
import type { AlgorithmId } from "@/algorithms/catalog";

export type { AlgorithmId };

export type Category =
  | "graphs"
  | "sorting"
  | "searching"
  | "dynamic-programming"
  | "greedy"
  | "divide-and-conquer"
  | "strings"
  | "backtracking"
  | "data-structures";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

/** Everything the explorer and landing page need. Contains no executable code. */
export interface AlgorithmInfo {
  readonly name: string;
  readonly shortName?: string;
  readonly category: Category;
  /** Further categories to list it under without duplicating it. */
  readonly alsoIn?: readonly Category[];
  readonly subcategory: string;
  readonly difficulty: Difficulty;
  readonly description: string;
  /** Worst case unless `cases` says more. */
  readonly time: string;
  readonly space: string;
  readonly cases?: { readonly best: string; readonly average: string; readonly worst: string };
  readonly stable?: boolean;
  readonly inPlace?: boolean;
  readonly preconditions: readonly string[];
  readonly view: ViewKind;
  readonly related: readonly string[];
}

export interface Issue {
  readonly message: string;
  /** Algorithms that do accept this input. */
  readonly suggestions?: readonly AlgorithmId[];
  /** Changes the user can choose to apply. Input is never changed silently. */
  readonly fixes?: readonly { readonly label: string; readonly patch: Values }[];
}

export interface AlgorithmModule<F extends Fields = Fields, O = unknown> {
  readonly pseudocode: readonly string[];
  readonly legend: readonly (readonly [Tone, string])[];
  /** Definitions shown beside the visualization, e.g. a DP state and recurrence. */
  readonly facts?: readonly (readonly [string, string])[];
  readonly fields: F;
  // Method syntax keeps specific modules assignable to the general type.
  /** Checks that involve meaning rather than field limits, e.g. "weights must be nonnegative". */
  check?(values: ValuesOf<F>): Issue | null;
  /** Deterministic. Reports steps to the recorder and returns the raw answer. */
  run(values: ValuesOf<F>, recorder: Recorder): O;
}
