/** What the dashboard knows. Everything is derived from a list of events. */
import { z } from "zod";

export const PROGRESS_VERSION = 1;
export const MAX_EVENTS = 20_000;

const base = { id: z.string().min(1).max(80), at: z.iso.datetime() };
const subject = z.string().min(1).max(80);
const category = z.string().min(1).max(40);
const count = z.number().int().min(0).max(1000);

export const eventSchema = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("challenge"),
    subject,
    category,
    isCorrect: z.boolean(),
    hints: count,
    /** The solution was shown before this answer. */
    wasRevealed: z.boolean(),
  }),
  z.object({
    ...base,
    kind: z.literal("prediction"),
    subject,
    category,
    isCorrect: z.boolean(),
    hints: count,
  }),
  z.object({
    ...base,
    kind: z.literal("manual"),
    subject,
    category,
    mistakes: count,
    hints: count,
    wasRevealed: z.boolean(),
  }),
  z.object({ ...base, kind: z.literal("counterexample"), subject }),
  z.object({ ...base, kind: z.literal("benchmark"), subject }),
  /** An execution was followed to its last step. Kept once per algorithm. */
  z.object({ ...base, kind: z.literal("execution"), subject }),
]);
export type ProgressEvent = z.infer<typeof eventSchema>;
type WithoutBase<E> = E extends unknown ? Omit<E, "id" | "at"> : never;
export type NewEvent = WithoutBase<ProgressEvent>;

export const progressFileSchema = z.object({
  app: z.literal("algoscope"),
  version: z.literal(PROGRESS_VERSION),
  events: z.array(eventSchema).max(MAX_EVENTS),
});

export const exportProgress = (events: readonly ProgressEvent[]): string =>
  JSON.stringify({ app: "algoscope", version: PROGRESS_VERSION, events }, null, 2);

export function importProgress(text: string): ProgressEvent[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  const parsed = progressFileSchema.safeParse(value);
  if (!parsed.success) throw new Error("This file is not an AlgoScope progress export.");
  return parsed.data.events;
}

export interface Score {
  readonly correct: number;
  readonly total: number;
}
const empty: Score = { correct: 0, total: 0 };
const add = (s: Score, isCorrect: boolean): Score => ({
  correct: s.correct + (isCorrect ? 1 : 0),
  total: s.total + 1,
});
export const accuracy = ({ correct, total }: Score): number | null =>
  total === 0 ? null : correct / total;

export interface Overview {
  readonly attempted: ReadonlySet<string>;
  readonly completed: ReadonlySet<string>;
  /** Challenges whose latest answer was wrong. */
  readonly open: readonly string[];
  readonly overall: Score;
  readonly byCategory: ReadonlyMap<string, Score>;
  readonly hints: number;
  readonly practiced: ReadonlySet<string>;
  /** Algorithms whose last step was reached. */
  readonly executed: ReadonlySet<string>;
  readonly predicted: ReadonlySet<string>;
  /** Algorithms that were run by hand to the end, without the solution. */
  readonly manual: ReadonlySet<string>;
  /** Problems for which a counterexample was found. */
  readonly refuted: ReadonlySet<string>;
  readonly manualRuns: number;
  readonly counterexamples: number;
  readonly benchmarks: number;
  readonly lastPractice: ProgressEvent | null;
  /** Answers per day, oldest first. */
  readonly days: readonly { readonly day: string; readonly score: Score }[];
}

const isAnswer = (e: ProgressEvent) => e.kind === "challenge" || e.kind === "prediction";

/** An answer counts as correct only when the solution was not shown before it. */
const countsAsCorrect = (e: ProgressEvent): boolean =>
  e.kind === "challenge" ? e.isCorrect && !e.wasRevealed : e.kind === "prediction" && e.isCorrect;

export function summarizeProgress(events: readonly ProgressEvent[]): Overview {
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));
  const attempted = new Set<string>();
  const completed = new Set<string>();
  const latest = new Map<string, boolean>();
  const byCategory = new Map<string, Score>();
  const days = new Map<string, Score>();
  const practiced = new Set<string>();
  let overall = empty;
  let hints = 0;
  for (const e of sorted) {
    if (isAnswer(e)) {
      const isCorrect = countsAsCorrect(e);
      overall = add(overall, isCorrect);
      if ("category" in e)
        byCategory.set(e.category, add(byCategory.get(e.category) ?? empty, isCorrect));
      const day = e.at.slice(0, 10);
      days.set(day, add(days.get(day) ?? empty, isCorrect));
    }
    if ("hints" in e) hints += e.hints;
    if (e.kind === "challenge") {
      attempted.add(e.subject);
      if (countsAsCorrect(e)) completed.add(e.subject);
      latest.set(e.subject, countsAsCorrect(e));
    }
    if (e.kind === "prediction" || e.kind === "manual") practiced.add(e.subject);
  }
  const of = (kind: ProgressEvent["kind"]) => sorted.filter((e) => e.kind === kind);
  return {
    attempted,
    completed,
    open: [...latest].filter(([, isCorrect]) => !isCorrect).map(([id]) => id),
    overall,
    byCategory,
    hints,
    practiced,
    executed: new Set(of("execution").map((e) => e.subject)),
    predicted: new Set(of("prediction").map((e) => e.subject)),
    manual: new Set(
      sorted.flatMap((e) => (e.kind === "manual" && !e.wasRevealed ? [e.subject] : [])),
    ),
    // The subject is "problem/strategy".
    refuted: new Set(of("counterexample").map((e) => e.subject.split("/")[0] ?? "")),
    manualRuns: of("manual").length,
    counterexamples: of("counterexample").length,
    benchmarks: of("benchmark").length,
    lastPractice: sorted.filter((e) => isAnswer(e) || e.kind === "manual").at(-1) ?? null,
    days: [...days].map(([day, score]) => ({ day, score })),
  };
}

export interface Suggestion {
  readonly category: string;
  readonly reason: string;
}

/** Areas to work on: low accuracy first, then areas without any answer. */
export function suggestAreas(
  overview: Pick<Overview, "byCategory">,
  categories: readonly string[],
): Suggestion[] {
  const weak = [...overview.byCategory]
    .filter(([, s]) => s.total >= 2 && s.correct / s.total < 0.7)
    .sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total)
    .map(([category, s]) => ({
      category,
      reason: `${s.correct} of ${s.total} answers were correct so far.`,
    }));
  const untouched = categories
    .filter((c) => !overview.byCategory.has(c))
    .map((category) => ({ category, reason: "You have not answered anything here yet." }));
  return [...weak, ...untouched].slice(0, 3);
}
