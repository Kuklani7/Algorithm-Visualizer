import type { ExecutionStep } from "@/types/execution";
import { SnapshotHistory, type ExecutionHistory } from "./history";

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/** Collects immutable snapshots, so algorithms are free to keep mutating their own state. */
export class TraceRecorder {
  readonly #steps: ExecutionStep[] = [];

  record(step: Omit<ExecutionStep, "index">): void {
    this.#steps.push(deepFreeze({ ...structuredClone(step), index: this.#steps.length }));
  }

  finish(): ExecutionHistory {
    return new SnapshotHistory([...this.#steps]);
  }
}
