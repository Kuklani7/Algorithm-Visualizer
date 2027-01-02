import { defaultValues, execute } from "@/engine/execute";
import type { ExecutionHistory } from "@/engine/history";
import { silentRecorder } from "@/engine/recorder";
import type { Issue } from "@/types/algorithm";
import type { FieldValue, Values } from "@/types/input";
import type { ComparisonGroup, Lane, Relation } from "./groups";
import { measure, type MetricSeries } from "./metrics";

export interface LaneRun {
  readonly lane: Lane;
  readonly values: Values;
  readonly history: ExecutionHistory;
  readonly issue: Issue | null;
  /** One series per metric of the group. */
  readonly metrics: readonly MetricSeries[];
  readonly answer: string | null;
}

export function groupDefaults(group: ComparisonGroup): Values {
  return Object.fromEntries(
    Object.entries(group.fields).map(([key, field]): [string, FieldValue] => [key, field.default]),
  );
}

/** The input of one lane: its own copy of the shared values, plus its fixed options. */
export function laneValues(lane: Lane, shared: Values): Values {
  return { ...defaultValues(lane.module), ...structuredClone(shared), ...lane.fixed };
}

export function runLane(group: ComparisonGroup, lane: Lane, shared: Values): LaneRun {
  const values = laneValues(lane, shared);
  const { history, issue } = execute(lane.module, values);
  return {
    lane,
    values,
    history,
    issue,
    metrics: issue ? group.metrics.map(() => null) : measure(group.metrics, history),
    answer: issue ? null : group.answer(lane.module.run(values, silentRecorder), shared, lane),
  };
}

export interface PairNote extends Relation {
  readonly names: readonly [string, string];
}

/** One note per distinct explanation, with the pairs it applies to. */
export function relations(
  group: ComparisonGroup,
  lanes: readonly Lane[],
  values: Values,
): PairNote[] {
  const notes = lanes.flatMap((a, i) =>
    lanes
      .slice(i + 1)
      .map((b): PairNote => ({ ...group.relate(a, b, values), names: [a.name, b.name] })),
  );
  return notes.filter((n, i) => notes.findIndex((m) => m.text === n.text) === i);
}

/** Sentences about the finished runs. They use recorded numbers only. */
export function summarize(group: ComparisonGroup, runs: readonly LaneRun[]): string[] {
  const done = runs.filter((r) => r.answer !== null);
  if (done.length < 2) return [];
  const sentences: string[] = [];
  const answers = new Set(done.map((r) => r.answer));
  sentences.push(
    answers.size === 1
      ? `All of them arrive at the same answer: ${done[0]?.answer}.`
      : `The answers differ. ${done.map((r) => `${r.lane.name}: ${r.answer}`).join(". ")}.`,
  );
  group.metrics.forEach((metric, m) => {
    const values = done.flatMap((r) => {
      const value = r.metrics[m]?.at(-1);
      return value === undefined ? [] : [{ name: r.lane.name, value }];
    });
    if (values.length < 2) return;
    const [low] = [...values].sort((a, b) => a.value - b.value);
    const [high] = [...values].sort((a, b) => b.value - a.value);
    if (!low || !high) return;
    sentences.push(
      low.value === high.value
        ? `${metric.label}: ${low.value} for each of them.`
        : `${metric.label}: fewest with ${low.name} (${low.value}), most with ${high.name} (${high.value}).`,
    );
  });
  return sentences;
}
