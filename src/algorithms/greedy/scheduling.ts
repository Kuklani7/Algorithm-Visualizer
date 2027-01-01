import {
  bar,
  byEnd,
  byStart,
  intervalField,
  intervalIssue,
  intervalName,
  parseIntervals,
  span,
  timeline,
  type Interval,
} from "@/algorithms/shared/intervals";
import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { Tone } from "@/types/view";
import { MinHeap } from "@/utils/min-heap";

export const intervalScheduling = defineAlgorithm({
  pseudocode: [
    "INTERVAL-SCHEDULING(I)",
    "  sort the intervals by finishing time",
    "  last ← −∞",
    "  for each interval i in that order",
    "    if start[i] ≥ last",
    "      select i; last ← end[i]",
    "    else reject i",
  ],
  legend: [
    ["idle", "Waiting"],
    ["current", "Being considered"],
    ["done", "Selected"],
    ["off", "Rejected"],
  ],
  facts: [
    [
      "Exchange argument",
      "Take any best schedule. Replacing its first interval with the one that finishes earliest never causes a conflict, and the size stays the same. Repeating this turns it into the greedy schedule.",
    ],
  ],
  fields: {
    intervals: intervalField([
      { start: 0, end: 6 },
      { start: 1, end: 4 },
      { start: 3, end: 5 },
      { start: 3, end: 8 },
      { start: 4, end: 7 },
      { start: 5, end: 9 },
      { start: 6, end: 10 },
      { start: 8, end: 11 },
    ]),
  },
  check: intervalIssue,
  run({ intervals }, recorder) {
    const sorted = parseIntervals(intervals).sort(byEnd);
    const tones = new Map<number, Tone>();
    const chosen: Interval[] = [];
    let last = -Infinity;
    const step = (details: Omit<StepInput, "views">) =>
      recorder.step(() => ({
        ...details,
        counters: { selected: chosen.length },
        views: [
          timeline(
            "Intervals by finishing time",
            sorted.map((i) => ({
              label: i.label,
              bars: [bar(i, tones.get(i.index) ?? "idle", `${i.start}–${i.end}`)],
            })),
            chosen.length > 0 ? [{ at: last, label: "last" }] : [],
          ),
        ],
      }));
    step({
      op: "Sort",
      lines: [1, 2, 3],
      text: "The interval that finishes first leaves the most room for the others, so it is always a safe choice.",
    });
    for (const i of sorted) {
      tones.set(i.index, "current");
      step({
        op: "Consider",
        lines: [4],
        text: `${span(i)} has the earliest finishing time of those left.`,
        vars: { last: chosen.length > 0 ? last : "−∞", start: i.start, end: i.end },
      });
      const fits = i.start >= last;
      const before = last;
      tones.set(i.index, fits ? "done" : "off");
      if (fits) {
        chosen.push(i);
        last = i.end;
      }
      step({
        op: fits ? "Select" : "Reject",
        lines: fits ? [5, 6] : [5, 7],
        text: fits
          ? `${i.label} starts at ${i.start}, when nothing selected is running, so it is selected.`
          : `${i.label} starts at ${i.start}, before the last selected interval ends at ${before}.`,
        vars: { last, start: i.start, end: i.end },
      });
    }
    const names = chosen.map((i) => i.label);
    step({
      op: "Finished",
      lines: [4],
      text: "No selection of compatible intervals can be larger.",
      result: `${chosen.length} ${chosen.length === 1 ? "interval" : "intervals"}${names.length > 0 ? `: ${names.join(", ")}` : ""}`,
    });
    return chosen.map((i) => i.index);
  },
});

export const intervalPartitioning = defineAlgorithm({
  pseudocode: [
    "INTERVAL-PARTITIONING(I)",
    "  sort the intervals by starting time",
    "  PQ ← empty queue of rooms by finishing time",
    "  for each interval i in that order",
    "    if the earliest finishing time in PQ ≤ start[i]",
    "      put i in that room and update its time",
    "    else open a new room for i",
    "  return the number of rooms",
  ],
  legend: [
    ["current", "Just placed"],
    ["done", "Placed"],
    ["idle", "Waiting"],
  ],
  facts: [
    [
      "Lower bound",
      "If d intervals overlap at one moment, at least d rooms are needed. The algorithm opens room d only at such a moment, so it uses exactly the maximum depth.",
    ],
  ],
  fields: {
    intervals: intervalField([
      { start: 0, end: 5 },
      { start: 0, end: 3 },
      { start: 1, end: 4 },
      { start: 3, end: 7 },
      { start: 4, end: 9 },
      { start: 5, end: 8 },
      { start: 7, end: 10 },
      { start: 8, end: 11 },
    ]),
  },
  check: intervalIssue,
  run({ intervals }, recorder) {
    const sorted = parseIntervals(intervals).sort(byStart);
    const rooms: Interval[][] = [];
    const queue = new MinHeap<{ room: number; end: number }>(
      (a, b) => a.end - b.end || a.room - b.room,
    );
    const depthAt = (time: number) => sorted.filter((i) => i.start <= time && time < i.end).length;
    const depth = Math.max(0, ...sorted.map((i) => depthAt(i.start)));
    let placed = 0;
    const step = (details: Omit<StepInput, "views">, current?: Interval) =>
      recorder.step(() => ({
        ...details,
        counters: { rooms: rooms.length, "maximum overlap": depth },
        views: [
          timeline(
            "Rooms",
            rooms.length > 0
              ? rooms.map((list, r) => ({
                  label: `Room ${r + 1}`,
                  bars: list.map((i) => bar(i, i === current ? "current" : "done")),
                }))
              : sorted.map((i) => ({ label: i.label, bars: [bar(i, "idle")] })),
          ),
          {
            kind: "sequence",
            title: "Rooms by finishing time",
            hint: "earliest first",
            items: queue
              .toSorted()
              .map(({ room, end }) => ({ id: String(room), label: `Room ${room + 1}: ${end}` })),
          },
          {
            kind: "sequence",
            title: "Waiting",
            items: sorted.slice(placed).map((i) => ({ id: i.label, label: span(i) })),
          },
        ],
      }));
    step({
      op: "Sort",
      lines: [1, 2, 3],
      text: "Intervals are placed in the order in which they start.",
    });
    for (const i of sorted) {
      const free = queue.toSorted()[0];
      const reuse = free !== undefined && free.end <= i.start;
      const room = reuse ? free.room : rooms.length;
      if (reuse) queue.pop();
      queue.push({ room, end: i.end });
      rooms[room] = [...(rooms[room] ?? []), i];
      placed++;
      step(
        {
          op: reuse ? "Reuse room" : "Open room",
          lines: reuse ? [4, 5, 6] : [4, 5, 7],
          text: reuse
            ? `Room ${room + 1} is free from time ${free.end}, so ${span(i)} can use it.`
            : free
              ? `Even the earliest room is busy until ${free.end}. ${span(i)} needs a new one.`
              : `No room is open yet, so ${span(i)} gets the first one.`,
          vars: { interval: i.label, start: i.start },
        },
        i,
      );
    }
    step({
      op: "Finished",
      lines: [8],
      text: `At some moment ${depth} ${depth === 1 ? "interval is" : "intervals are"} running at once, so fewer rooms are impossible.`,
      result: `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}, maximum overlap ${depth}`,
    });
    return { rooms: rooms.map((list) => list.map((i) => i.index)), depth };
  },
});

export const minimizeLateness = defineAlgorithm({
  pseudocode: [
    "MINIMIZE-LATENESS(jobs)",
    "  sort the jobs by deadline",
    "  t ← 0",
    "  for each job j in that order",
    "    run j from t to t + time[j]",
    "    t ← t + time[j]",
    "    lateness[j] ← t − deadline[j]",
    "  return the largest lateness",
  ],
  legend: [
    ["current", "Just scheduled"],
    ["done", "On time"],
    ["bad", "Late"],
  ],
  facts: [
    ["Lateness", "completion − deadline. It is negative when a job finishes early."],
    ["Tardiness", "max(0, lateness). Finishing early earns nothing."],
    [
      "Exchange argument",
      "If two neighboring jobs are out of deadline order, swapping them never increases the maximum lateness.",
    ],
  ],
  fields: {
    jobs: {
      type: "rows",
      label: "Jobs",
      rowName: "Job",
      maxLength: 10,
      columns: [
        { key: "time", label: "Processing time", min: 1, max: 20 },
        { key: "deadline", label: "Deadline", min: 0, max: 99 },
      ],
      default: [
        { time: 3, deadline: 6 },
        { time: 2, deadline: 8 },
        { time: 1, deadline: 9 },
        { time: 4, deadline: 9 },
        { time: 3, deadline: 14 },
        { time: 2, deadline: 11 },
      ],
    },
  },
  run({ jobs }, recorder) {
    const sorted = jobs
      .map((job, index) => ({
        index,
        label: intervalName(index),
        time: job.time ?? 0,
        deadline: job.deadline ?? 0,
      }))
      .sort((a, b) => a.deadline - b.deadline || a.index - b.index);
    const done: {
      label: string;
      index: number;
      start: number;
      end: number;
      deadline: number;
      lateness: number;
    }[] = [];
    let time = 0;
    const largest = () => (done.length > 0 ? Math.max(...done.map((j) => j.lateness)) : 0);
    const step = (details: Omit<StepInput, "views">, current?: string) =>
      recorder.step(() => ({
        ...details,
        views: [
          timeline(
            "Schedule",
            [
              {
                label: "Machine",
                bars: done.map((j) => ({
                  id: j.label,
                  label: j.label,
                  start: j.start,
                  end: j.end,
                  tone:
                    j.label === current
                      ? ("current" as const)
                      : j.lateness > 0
                        ? ("bad" as const)
                        : ("done" as const),
                })),
              },
            ],
            sorted.map((j) => ({ at: j.deadline, label: `d(${j.label})` })),
          ),
          {
            kind: "table",
            title: "Jobs by deadline",
            corner: "Job",
            columns: sorted.map((j) => j.label),
            rows: [
              { label: "Time", cells: sorted.map((j) => ({ value: String(j.time) })) },
              { label: "Deadline", cells: sorted.map((j) => ({ value: String(j.deadline) })) },
              {
                label: "Completion",
                cells: sorted.map((_, k) => ({ value: done[k]?.end.toString() ?? null })),
              },
              {
                label: "Lateness",
                cells: sorted.map((_, k) => ({ value: done[k]?.lateness.toString() ?? null })),
              },
              {
                label: "Tardiness",
                cells: sorted.map((_, k) => {
                  const job = done[k];
                  return { value: job ? String(Math.max(0, job.lateness)) : null };
                }),
              },
            ],
          },
        ],
      }));
    step({
      op: "Sort",
      lines: [1, 2, 3],
      text: "Jobs run in order of deadline. How long each one takes does not affect the order.",
    });
    for (const job of sorted) {
      const start = time;
      time += job.time;
      const lateness = time - job.deadline;
      done.push({ ...job, start, end: time, lateness });
      step(
        {
          op: "Schedule",
          lines: [4, 5, 6, 7],
          text: `Job ${job.label} runs from ${start} to ${time}. ${lateness > 0 ? `That is ${lateness} past its deadline.` : lateness === 0 ? "It finishes exactly on time." : `It finishes ${-lateness} early.`}`,
          formula: `lateness(${job.label}) = ${time} − ${job.deadline} = ${lateness}`,
          vars: { t: time, "largest lateness": largest() },
        },
        job.label,
      );
    }
    const max = largest();
    step({
      op: "Finished",
      lines: [8],
      text:
        jobs.length === 0
          ? "There are no jobs to schedule."
          : "No other order has a smaller maximum lateness.",
      result: `Maximum lateness ${max}, maximum tardiness ${Math.max(0, max)}`,
    });
    return { maximum: max, order: sorted.map((j) => j.index) };
  },
});
