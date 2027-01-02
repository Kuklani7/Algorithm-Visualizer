import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultConfig } from "@/benchmark/config";
import {
  comparisonProblem,
  createExperiment,
  exportCsv,
  exportJson,
  importExperiment,
  parseExperiment,
  type Experiment,
} from "@/benchmark/experiment";
import {
  accuracy,
  exportProgress,
  importProgress,
  suggestAreas,
  summarizeProgress,
  type ProgressEvent,
} from "@/learning/progress";
import {
  loadActivity,
  logActivity,
  mergeActivity,
  resetActivity,
  useActivity,
} from "@/learning/activity";
import * as database from "@/storage/database";
import { csvCell } from "@/storage/files";

const experiment: Experiment = createExperiment(
  {
    config: defaultConfig(),
    status: "complete",
    environment: { browser: "Test", processors: 4, resolution: 0.1 },
    measurements: [
      {
        core: "merge-sort",
        point: 0,
        size: 500,
        dimensions: { n: 500 },
        status: "ok",
        samples: [1, 3, 2],
        batch: 2,
        belowResolution: false,
        ops: { comparisons: 3856 },
      },
    ],
  },
  new Date("2027-01-01T12:00:00Z"),
  "first",
);

describe("database", () => {
  beforeEach(() => database.clear("experiments"));
  it("writes, reads, replaces and removes", async () => {
    await database.write("experiments", experiment);
    await database.write("experiments", { ...experiment, name: "Renamed" });
    const all = await database.readAll("experiments");
    expect(all).toHaveLength(1);
    expect(parseExperiment(all[0])?.name).toBe("Renamed");
    expect(await database.readOne("experiments", "first")).toBeDefined();
    await database.remove("experiments", "first");
    expect(await database.readAll("experiments")).toEqual([]);
    expect(await database.isPersistent()).toBe(true);
  });
  it("keeps data in memory where IndexedDB is missing", async () => {
    vi.resetModules();
    vi.stubGlobal("indexedDB", undefined);
    const fallback = await import("@/storage/database");
    await fallback.write("experiments", experiment);
    expect(await fallback.readAll("experiments")).toHaveLength(1);
    expect(await fallback.isPersistent()).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe("experiment files", () => {
  it("survives a round trip through JSON", () => {
    expect(importExperiment(exportJson(experiment))).toEqual(experiment);
  });
  it.each([
    ["not json", /not valid JSON/],
    ["{}", /not an AlgoScope experiment/],
    [JSON.stringify({ ...experiment, version: 99 }), /not an AlgoScope experiment/],
    [
      JSON.stringify({ ...experiment, config: { ...experiment.config, family: "nope" } }),
      /not an AlgoScope experiment/,
    ],
    [
      JSON.stringify({
        ...experiment,
        measurements: [{ ...experiment.measurements[0], samples: [-1] }],
      }),
      /not an AlgoScope experiment/,
    ],
  ])("refuses %s", (text, message) => {
    expect(() => importExperiment(text)).toThrow(message);
  });
  it("writes one CSV row per measurement", () => {
    const [header = "", row = ""] = exportCsv(experiment).split("\r\n");
    expect(header.split(",")).toContain("median (ms)");
    const at = header.split(",").indexOf("median (ms)");
    // The name contains a comma and is therefore quoted.
    expect(row.replace(/"[^"]*"/g, "name").split(",")[at]).toBe("2");
  });
  it("keeps spreadsheets from running text as a formula", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell('say "hi", now')).toBe('"say ""hi"", now"');
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell(NaN)).toBe("");
  });
  it("compares only what is comparable", () => {
    expect(comparisonProblem(experiment, experiment)).toBeNull();
    const other = (patch: Partial<Experiment["config"]>) => ({
      ...experiment,
      config: { ...experiment.config, ...patch },
    });
    expect(comparisonProblem(experiment, other({ distribution: "sorted" }))).toMatch(
      /kinds of data/,
    );
    expect(comparisonProblem(experiment, other({ family: "lcs" }))).toMatch(/different problems/);
  });
});

const at = (day: number, id: string) => ({ id, at: `2027-01-0${day}T10:00:00.000Z` });
const events: ProgressEvent[] = [
  {
    ...at(1, "a"),
    kind: "challenge",
    subject: "c1",
    category: "sorting",
    isCorrect: false,
    hints: 1,
    wasRevealed: false,
  },
  {
    ...at(2, "b"),
    kind: "challenge",
    subject: "c1",
    category: "sorting",
    isCorrect: true,
    hints: 0,
    wasRevealed: false,
  },
  {
    ...at(2, "c"),
    kind: "challenge",
    subject: "c2",
    category: "greedy",
    isCorrect: true,
    hints: 3,
    wasRevealed: true,
  },
  {
    ...at(3, "d"),
    kind: "prediction",
    subject: "bfs",
    category: "graphs",
    isCorrect: true,
    hints: 0,
  },
  {
    ...at(4, "e"),
    kind: "manual",
    subject: "prim",
    category: "graphs",
    mistakes: 2,
    hints: 1,
    wasRevealed: false,
  },
  { ...at(5, "f"), kind: "counterexample", subject: "coins" },
];

describe("progress", () => {
  it("is derived from the events", () => {
    const o = summarizeProgress([...events].reverse());
    expect([...o.attempted]).toEqual(["c1", "c2"]);
    // A shown solution does not complete a challenge.
    expect([...o.completed]).toEqual(["c1"]);
    expect(o.open).toEqual(["c2"]);
    expect(o.overall).toEqual({ correct: 2, total: 4 });
    expect(accuracy(o.overall)).toBe(0.5);
    expect(o.hints).toBe(5);
    expect([...o.practiced]).toEqual(["bfs", "prim"]);
    expect([o.manualRuns, o.counterexamples, o.benchmarks]).toEqual([1, 1, 0]);
    expect(o.lastPractice?.id).toBe("e");
    expect(o.days.map((d) => d.day)).toEqual(["2027-01-01", "2027-01-02", "2027-01-03"]);
  });
  it("handles an empty history", () => {
    const o = summarizeProgress([]);
    expect(accuracy(o.overall)).toBeNull();
    expect(o.lastPractice).toBeNull();
  });
  it("suggests weak and untouched areas", () => {
    const areas = suggestAreas(summarizeProgress(events), ["sorting", "graphs", "searching"]);
    expect(areas.map((a) => a.category)).toEqual(["sorting", "searching"]);
  });
  it("round-trips through a file and refuses other files", () => {
    expect(importProgress(exportProgress(events))).toEqual(events);
    expect(() => importProgress("[]")).toThrow(/not an AlgoScope progress/);
    expect(() => importProgress("{")).toThrow(/not valid JSON/);
  });
  it("is stored, merged without duplicates and reset", async () => {
    await resetActivity();
    logActivity({ kind: "benchmark", subject: "bfs" });
    await mergeActivity(events);
    await mergeActivity(events);
    expect(useActivity.getState().events).toHaveLength(events.length + 1);
    await resetActivity();
    await loadActivity();
    expect(useActivity.getState()).toMatchObject({ status: "ready", events: [], problem: null });
  });
});
