/** Differential testing: run a strategy and a correct algorithm on many inputs and compare. */
import { defaultValues } from "@/engine/execute";
import { validateFields } from "@/engine/validate";
import type { Values } from "@/types/input";
import { createRandom } from "@/utils/random";
import type { CounterexampleProblem, FlawedStrategy } from "./types";

export const NOT_FOUND = "No counterexample was found within the selected search limits.";

export const METHODS = {
  random: {
    label: "Random inputs",
    help: "Reproducible from the seed. Sizes grow during the search.",
  },
  enumerate: {
    label: "Small inputs in order",
    help: "Systematic, smallest first. Ignores the seed.",
  },
  examples: {
    label: "Known examples",
    help: "Inputs that are stored because they are instructive.",
  },
} as const;
export type Method = keyof typeof METHODS;

export const SEARCH_LIMITS = {
  attempts: { min: 1, max: 200_000 },
  seconds: { min: 1, max: 30 },
  wanted: { min: 1, max: 5 },
} as const;

export interface SearchOptions {
  readonly method: Method;
  readonly seed: number;
  readonly maxAttempts: number;
  readonly maxSize: number;
  readonly seconds: number;
  /** How many different counterexamples to collect. */
  readonly wanted: number;
}
export interface SearchProgress {
  readonly tested: number;
  /** Inputs that satisfied all conditions. Only these were compared. */
  readonly valid: number;
  readonly found: readonly Values[];
}
export type StopReason = "found" | "attempts" | "time" | "exhausted" | "cancelled";
export interface SearchResult extends SearchProgress {
  readonly reason: StopReason;
}
export interface SearchHooks {
  readonly now: () => number;
  readonly pause: () => Promise<void>;
  readonly isCancelled: () => boolean;
  readonly onProgress: (progress: SearchProgress) => void;
}

/** The complete input of a strategy or the reference: defaults, shared values, options. */
export function inputFor(target: Pick<FlawedStrategy, "module" | "fixed">, values: Values): Values {
  return { ...defaultValues(target.module), ...structuredClone(values), ...target.fixed };
}

/** Whether both sides accept the input, so that a comparison is fair. */
export function inputProblem(
  problem: CounterexampleProblem,
  strategy: FlawedStrategy,
  values: Values,
): string | null {
  const issue = validateFields(problem.fields, values);
  if (issue) return issue.message;
  for (const target of [strategy, problem.reference]) {
    const input = inputFor(target, values);
    const reason = validateFields(target.module.fields, input) ?? target.module.check?.(input);
    if (reason) return reason.message;
  }
  return problem.isFair?.(values) === false ? "This input does not allow a fair comparison." : null;
}

function* candidates(
  problem: CounterexampleProblem,
  strategy: string,
  { method, seed, maxAttempts, maxSize }: SearchOptions,
): Generator<Values> {
  if (method === "examples") {
    for (const e of problem.examples)
      if (!e.strategies || e.strategies.includes(strategy)) yield e.values;
  } else if (method === "enumerate") yield* problem.enumerate(maxSize, strategy);
  else {
    const random = createRandom(seed);
    for (let i = 0; ; i++) {
      // Small inputs first: they are easier to understand.
      const share = Math.min(1, 0.3 + (1.4 * i) / Math.max(1, maxAttempts));
      yield problem.random(random, Math.max(1, Math.ceil(maxSize * share)));
    }
  }
}

const PAUSE_EVERY = 50;

export async function searchCounterexamples(
  problem: CounterexampleProblem,
  strategy: FlawedStrategy,
  options: SearchOptions,
  hooks: SearchHooks,
): Promise<SearchResult> {
  const end = hooks.now() + options.seconds * 1000;
  const found: Values[] = [];
  const seen = new Set<string>();
  let tested = 0;
  let valid = 0;
  const result = (reason: StopReason): SearchResult => ({
    tested,
    valid,
    found: [...found],
    reason,
  });
  for (const values of candidates(problem, strategy.id, options)) {
    if (tested >= options.maxAttempts) return result("attempts");
    if (tested % PAUSE_EVERY === 0) {
      hooks.onProgress({ tested, valid, found: [...found] });
      await hooks.pause();
      if (hooks.isCancelled()) return result("cancelled");
      if (hooks.now() > end) return result("time");
    }
    tested++;
    if (inputProblem(problem, strategy, values)) continue;
    valid++;
    if (!problem.judge(strategy.id, values)) continue;
    const key = problem.describe(values);
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(values);
    if (found.length >= options.wanted) return result("found");
  }
  return result(found.length > 0 ? "found" : "exhausted");
}

export interface Minimization {
  readonly values: Values;
  readonly before: number;
  readonly after: number;
  /** Simpler inputs that were tried. */
  readonly attempts: number;
  /** How many of them still failed and replaced the previous input. */
  readonly accepted: number;
  /** No single simplification works any more. Something smaller may still exist. */
  readonly isLocallyMinimal: boolean;
}

const isSimpler = (a: readonly [number, number], b: readonly [number, number]) =>
  a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

/** Simplifies an input step by step as long as the strategy still fails on it. */
export function minimizeCounterexample(
  problem: CounterexampleProblem,
  strategy: FlawedStrategy,
  start: Values,
  maxAttempts = 5000,
): Minimization {
  let current = start;
  let attempts = 0;
  let accepted = 0;
  let isLocallyMinimal = false;
  while (!isLocallyMinimal && attempts < maxAttempts) {
    isLocallyMinimal = true;
    for (const candidate of problem.shrink(current)) {
      if (attempts >= maxAttempts) {
        isLocallyMinimal = false;
        break;
      }
      if (!isSimpler(problem.measure(candidate), problem.measure(current))) continue;
      attempts++;
      if (inputProblem(problem, strategy, candidate) || !problem.judge(strategy.id, candidate))
        continue;
      current = candidate;
      accepted++;
      isLocallyMinimal = false;
      break;
    }
  }
  return {
    values: current,
    before: problem.measure(start)[0],
    after: problem.measure(current)[0],
    attempts,
    accepted,
    isLocallyMinimal,
  };
}
