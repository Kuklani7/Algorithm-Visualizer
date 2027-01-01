import type { AlgorithmModule, Issue } from "@/types/algorithm";
import type { Fields, FieldValue, Values, ValuesOf } from "@/types/input";
import { EMPTY_HISTORY, type ExecutionHistory } from "./history";
import { StepLimitError, TraceRecorder } from "./recorder";
import { validateFields } from "./validate";

export interface Execution {
  readonly history: ExecutionHistory;
  readonly issue: Issue | null;
}

export function defaultValues(module: AlgorithmModule): Values {
  return Object.fromEntries(
    Object.entries(module.fields).map(([key, field]): [string, FieldValue] => [key, field.default]),
  );
}

/** Validates, runs and records. Invalid input produces an issue instead of a history. */
export function execute(module: AlgorithmModule, values: Values): Execution {
  const issue = validateFields(module.fields, values) ?? module.check?.(values) ?? null;
  if (issue) return { history: EMPTY_HISTORY, issue };
  const recorder = new TraceRecorder();
  try {
    module.run(values, recorder);
  } catch (error) {
    if (error instanceof StepLimitError) {
      return { history: EMPTY_HISTORY, issue: { message: error.message } };
    }
    throw error;
  }
  return { history: recorder.finish(), issue: null };
}

/** Gives a module its precise field and output types while checking its shape. */
export function defineAlgorithm<const F extends Fields, O>(
  module: AlgorithmModule<F, O>,
): AlgorithmModule<F, O> {
  return module;
}

export type { ValuesOf };
