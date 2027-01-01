import type { Issue } from "@/types/algorithm";
import type { Row, RowsField } from "@/types/input";
import type { TimelineBar, TimelineView, Tone } from "@/types/view";

/**
 * Intervals are half-open, [start, end). One that starts exactly when another ends is
 * compatible with it, everywhere in the application.
 */
export interface Interval {
  /** Position in the input. */
  readonly index: number;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly weight: number;
}

const MAX_TIME = 40;
export const intervalName = (index: number) => String.fromCharCode(97 + index);

export function intervalField(rows: readonly Row[], weighted = false): RowsField {
  return {
    type: "rows",
    label: "Intervals",
    rowName: "Interval",
    default: rows,
    maxLength: 12,
    columns: [
      { key: "start", label: "Start", min: 0, max: MAX_TIME },
      { key: "end", label: "End", min: 0, max: MAX_TIME },
      ...(weighted ? [{ key: "weight", label: "Weight", min: 1, max: 99 }] : []),
    ],
    help: "Up to 12 intervals between times 0 and 40. One may start exactly when another ends.",
  };
}

export const parseIntervals = (rows: readonly Row[]): Interval[] =>
  rows.map((row, index) => ({
    index,
    label: intervalName(index),
    start: row.start ?? 0,
    end: row.end ?? 0,
    weight: row.weight ?? 1,
  }));

export function intervalIssue({ intervals }: { intervals: readonly Row[] }): Issue | null {
  const bad = parseIntervals(intervals).find((i) => i.end <= i.start);
  return bad
    ? {
        message: `Interval ${bad.label} ends at ${bad.end} but starts at ${bad.start}. An interval must end after it starts.`,
      }
    : null;
}

export const byEnd = (a: Interval, b: Interval) =>
  a.end - b.end || a.start - b.start || a.index - b.index;
export const byStart = (a: Interval, b: Interval) =>
  a.start - b.start || a.end - b.end || a.index - b.index;
export const span = (i: Interval) => `${i.label} [${i.start}, ${i.end})`;

export function timeline(
  title: string,
  rows: TimelineView["rows"],
  marks: TimelineView["marks"] = [],
): TimelineView {
  const end = Math.max(
    1,
    ...rows.flatMap((row) => row.bars.map((bar) => bar.end)),
    ...marks.map((m) => m.at),
  );
  return { kind: "timeline", title, slot: "stage", rows, marks, end };
}

export const bar = (i: Interval, tone: Tone, label = i.label): TimelineBar => ({
  id: i.label,
  label,
  start: i.start,
  end: i.end,
  tone,
});
