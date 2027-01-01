import type { View } from "./view";

export type VariableValue = string | number | boolean;

/** What an algorithm reports at each meaningful operation. */
export interface StepInput {
  /** Short name of the operation, e.g. "Dequeue" or "Backtrack". */
  readonly op: string;
  /** 1-based pseudocode lines being executed. */
  readonly lines: readonly number[];
  readonly text: string;
  /** The current recurrence or comparison with real numbers substituted. */
  readonly formula?: string;
  readonly vars?: Readonly<Record<string, VariableValue>>;
  readonly counters?: Readonly<Record<string, number>>;
  /** Final answer, set on the closing step. */
  readonly result?: string;
  readonly views: readonly View[];
}

export interface Step extends StepInput {
  readonly index: number;
}
