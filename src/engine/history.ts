import type { Step } from "@/types/step";
import { applyPatch, type Patch } from "./patch";

export interface StepSummary {
  readonly op: string;
  readonly text: string;
}

/** Read-only access to an execution. Consumers never see how steps are stored. */
export interface ExecutionHistory {
  readonly length: number;
  /** One line per step, available without rebuilding any step. */
  readonly summaries: readonly StepSummary[];
  at(index: number): Step | null;
}

export const EMPTY_HISTORY: ExecutionHistory = { length: 0, summaries: [], at: () => null };

export const CHECKPOINT_INTERVAL = 32;

/**
 * Stores every 32nd step whole and only the changes in between. Any step is rebuilt from
 * the checkpoint before it, so stepping backward costs the same as stepping forward.
 */
export class CheckpointHistory implements ExecutionHistory {
  readonly #checkpoints: readonly Step[];
  readonly #patches: readonly (Patch | null)[];
  readonly summaries: readonly StepSummary[];
  #last: Step | null = null;

  constructor(
    checkpoints: readonly Step[],
    patches: readonly (Patch | null)[],
    summaries: readonly StepSummary[],
  ) {
    this.#checkpoints = checkpoints;
    this.#patches = patches;
    this.summaries = summaries;
  }

  get length(): number {
    return this.summaries.length;
  }

  at(index: number): Step | null {
    const segment = Math.floor(index / CHECKPOINT_INTERVAL);
    const checkpoint = index < this.length ? this.#checkpoints[segment] : undefined;
    if (!checkpoint) return null;

    // Continue from the last step read when it lies between the checkpoint and the target.
    const isAhead = this.#last && this.#last.index >= checkpoint.index && this.#last.index <= index;
    let step: Step = isAhead && this.#last ? this.#last : checkpoint;
    for (let i = step.index + 1; i <= index; i++) {
      const patch = this.#patches[i];
      if (patch) step = applyPatch(step, patch) as Step;
    }
    this.#last = step;
    return step;
  }
}
