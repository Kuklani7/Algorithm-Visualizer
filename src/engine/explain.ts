/** Explains a step from the execution alone: what changed, which line ran, what follows. */
import type { AlgorithmModule } from "@/types/algorithm";
import type { ExecutionHistory } from "./history";

export interface Change {
  readonly name: string;
  readonly before: string;
  readonly after: string;
}
export interface StepDetails {
  readonly lines: readonly string[];
  readonly changes: readonly Change[];
  readonly next: string | null;
}
const show = (value: unknown) => (value === undefined || value === "" ? "nothing" : String(value));

export function explainStep(
  module: Pick<AlgorithmModule, "pseudocode">,
  history: ExecutionHistory,
  index: number,
): StepDetails | null {
  const step = history.at(index);
  if (!step) return null;
  const before = index > 0 ? history.at(index - 1) : null;
  const states = [before, step].map((s) => ({ ...s?.vars, ...s?.counters }));
  const [old = {}, now = {}] = states as Record<string, unknown>[];
  const names = [...new Set([...Object.keys(old), ...Object.keys(now)])];
  return {
    lines: step.lines.flatMap((l) => module.pseudocode[l - 1]?.trim() ?? []),
    changes: before
      ? names
          .filter((n) => old[n] !== now[n])
          .map((name) => ({ name, before: show(old[name]), after: show(now[name]) }))
      : [],
    next: history.summaries[index + 1]?.op ?? null,
  };
}
