import type { Step, StepInput } from "@/types/step";
import { CHECKPOINT_INTERVAL, CheckpointHistory, type StepSummary } from "./history";
import { applyPatch, diff, type Patch } from "./patch";

/**
 * Where algorithms report progress. Steps are passed as functions, so running an algorithm
 * with the silent recorder skips all visualization work.
 */
export interface Recorder {
  step(build: () => StepInput): void;
}

export const silentRecorder: Recorder = { step: () => {} };

/** Bounds memory and guards against runaway execution. */
export const MAX_STEPS = 5000;

export class StepLimitError extends Error {
  constructor() {
    super(`This input needs more than ${MAX_STEPS} steps to visualize. Try a smaller one.`);
    this.name = "StepLimitError";
  }
}

export class TraceRecorder implements Recorder {
  readonly #checkpoints: Step[] = [];
  readonly #patches: (Patch | null)[] = [];
  readonly #summaries: StepSummary[] = [];
  #previous: Step | null = null;

  step(build: () => StepInput): void {
    const index = this.#summaries.length;
    if (index >= MAX_STEPS) throw new StepLimitError();

    const step: Step = { ...build(), index };
    // Set values inside a patch are clones, so algorithms may keep mutating their state.
    const patch = diff(this.#previous, step);
    const stored = patch ? (applyPatch(this.#previous, patch) as Step) : step;
    if (index % CHECKPOINT_INTERVAL === 0) {
      this.#checkpoints.push(stored);
      this.#patches.push(null);
    } else {
      this.#patches.push(patch);
    }
    this.#summaries.push({ op: step.op, text: step.text });
    this.#previous = stored;
  }

  finish(): CheckpointHistory {
    return new CheckpointHistory(this.#checkpoints, this.#patches, this.#summaries);
  }
}
