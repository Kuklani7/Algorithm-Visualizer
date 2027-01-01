import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import {
  bar,
  byEnd,
  intervalField,
  intervalIssue,
  parseIntervals,
  span,
  timeline,
} from "@/algorithms/shared/intervals";
import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { Tone } from "@/types/view";

export const weightedIntervalScheduling = defineAlgorithm({
  pseudocode: [
    "WEIGHTED-INTERVALS(I)",
    "  sort the intervals by finishing time",
    "  p(j) ← the last interval that ends by the start of j",
    "  OPT(0) ← 0",
    "  for j ← 1 to n",
    "    take ← weight[j] + OPT(p(j))",
    "    skip ← OPT(j − 1)",
    "    OPT(j) ← max(take, skip)",
    "  walk back from n: if take > skip, select j",
    "    and jump to p(j); otherwise go to j − 1",
  ],
  legend: [...DP_LEGEND.slice(0, 2), ["path", "Selected"], ["off", "Not selected"]],
  facts: [
    ["State", "OPT(j) is the largest total weight using the first j intervals by finishing time."],
    ["Base case", "OPT(0) = 0"],
    ["Recurrence", "OPT(j) = max(weight[j] + OPT(p(j)), OPT(j−1))"],
  ],
  fields: {
    intervals: intervalField(
      [
        { start: 0, end: 3, weight: 3 },
        { start: 1, end: 5, weight: 5 },
        { start: 4, end: 7, weight: 6 },
        { start: 3, end: 9, weight: 8 },
        { start: 6, end: 10, weight: 4 },
        { start: 9, end: 12, weight: 5 },
      ],
      true,
    ),
  },
  check: intervalIssue,
  run({ intervals }, recorder) {
    const sorted = parseIntervals(intervals).sort(byEnd);
    const n = sorted.length;
    // Ends are sorted, so the last compatible interval is found by binary search.
    const p = sorted.map(({ start }) => {
      let [lo, hi] = [0, n];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((sorted[mid]?.end ?? Infinity) <= start) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    });
    const table = new DpTable({
      title: "OPT(j)",
      corner: "j",
      columns: Array.from({ length: n + 1 }, (_, j) => j),
      given: [
        { label: "Interval", values: ["", ...sorted.map((i) => i.label)] },
        { label: "Weight", values: ["", ...sorted.map((i) => i.weight)] },
        { label: "p(j)", values: ["", ...p] },
      ],
      rows: ["OPT"],
    });
    const step = (
      details: Omit<StepInput, "views">,
      tones: Readonly<Record<number, Tone>>,
      marks: Parameters<DpTable["view"]>[0] = [],
    ) =>
      recorder.step(() => ({
        ...details,
        views: [
          timeline(
            "Intervals by finishing time",
            sorted.map((i, k) => ({
              label: String(k + 1),
              bars: [bar(i, tones[k + 1] ?? "idle", `${i.label} (${i.weight})`)],
            })),
          ),
          table.view(marks, "panel"),
        ],
      }));

    const opt = [0];
    table.set(0, 0, 0, "OPT(0) = 0");
    step(
      {
        op: "Prepare",
        lines: [1, 2, 3, 4],
        text: "The intervals are sorted by finishing time. p(j) counts how many of them end before interval j starts, or exactly when it does.",
      },
      {},
    );
    for (let j = 1; j <= n; j++) {
      const interval = sorted[j - 1];
      if (!interval) break;
      const pj = p[j - 1] ?? 0;
      const take = interval.weight + (opt[pj] ?? 0);
      const skip = opt[j - 1] ?? 0;
      opt[j] = Math.max(take, skip);
      const formula = `OPT(${j}) = max(${interval.weight} + ${opt[pj]}, ${skip}) = ${opt[j]}`;
      table.set(
        0,
        j,
        opt[j] ?? 0,
        `${formula} — ${take > skip ? "take" : "skip"} ${interval.label}`,
      );
      step(
        {
          op: take > skip ? "Take" : "Skip",
          lines: [5, 6, 7, 8],
          text:
            take > skip
              ? `Taking ${span(interval)} works with the first ${pj} intervals and gives ${take}, more than ${skip} without it.`
              : `Taking ${span(interval)} would give ${take}, not more than ${skip} without it.`,
          formula,
          vars: { j, "p(j)": pj, take, skip },
        },
        { [j]: "current", ...(pj > 0 && { [pj]: "compare" }) },
        [
          [0, pj, "compare"],
          [0, j - 1, "compare"],
          [0, j, "current"],
        ],
      );
    }
    const chosen: number[] = [];
    for (let j = n; j > 0;) {
      const pj = p[j - 1] ?? 0;
      if ((sorted[j - 1]?.weight ?? 0) + (opt[pj] ?? 0) > (opt[j - 1] ?? 0)) {
        chosen.unshift(j);
        j = pj;
      } else j--;
    }
    const names = chosen.map((j) => sorted[j - 1]?.label ?? "");
    const tones = Object.fromEntries(
      sorted.map((_, k) => [k + 1, chosen.includes(k + 1) ? ("path" as const) : ("off" as const)]),
    );
    step(
      {
        op: "Finished",
        lines: [9, 10],
        text: "Walking back through the choices recovers the selected intervals. None of them overlap.",
        result: `Total weight ${opt[n]}: ${names.length > 0 ? names.join(", ") : "no intervals"}`,
      },
      tones,
      chosen.map((j) => [0, j, "path"] as const),
    );
    return { total: opt[n] ?? 0, chosen: chosen.map((j) => sorted[j - 1]?.index ?? 0) };
  },
});
