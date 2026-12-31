import type { ExecutionStep } from "@/types/execution";

/**
 * Read-only access to an execution. Consumers depend on this interface rather than on
 * an array, so a later implementation can replay events from periodic snapshots.
 */
export interface ExecutionHistory {
  readonly length: number;
  at(index: number): ExecutionStep | null;
}

export class SnapshotHistory implements ExecutionHistory {
  readonly #steps: readonly ExecutionStep[];

  constructor(steps: readonly ExecutionStep[]) {
    this.#steps = steps;
  }

  get length(): number {
    return this.#steps.length;
  }

  at(index: number): ExecutionStep | null {
    return this.#steps[index] ?? null;
  }
}
