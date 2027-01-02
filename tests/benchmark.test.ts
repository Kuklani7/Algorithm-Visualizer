import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closestCurve, CURVES, doublings, growthExponent, normalize } from "@/benchmark/complexity";
import {
  configProblems,
  defaultConfig,
  estimateSeconds,
  pointsOf,
  presetConfig,
  PRESETS,
  type BenchmarkConfig,
  type PresetId,
} from "@/benchmark/config";
import { runBenchmark, type RunCallbacks, type WorkerLike } from "@/benchmark/controller";
import { measurePoint, measureResolution, type EngineHooks } from "@/benchmark/engine";
import { FAMILIES } from "@/benchmark/families";
import type { Measurement, WorkerRequest, WorkerResponse } from "@/benchmark/protocol";
import { percentile, speedup, summarize } from "@/benchmark/statistics";
import { createWorkerLoop } from "@/benchmark/worker-loop";

const config: BenchmarkConfig = {
  ...defaultConfig(),
  cores: ["merge-sort", "quick-last"],
  min: 10,
  max: 30,
  increment: 10,
  trials: 4,
  warmups: 1,
};

describe("statistics", () => {
  it("matches values worked out by hand", () => {
    const s = summarize([4, 1, 3, 2]);
    expect(s).toMatchObject({
      count: 4,
      mean: 2.5,
      median: 2.5,
      min: 1,
      max: 4,
      p25: 1.75,
      p75: 3.25,
    });
    expect(s?.iqr).toBe(1.5);
    expect(s?.variance).toBeCloseTo(5 / 3);
    expect(s?.deviation).toBeCloseTo(Math.sqrt(5 / 3));
    expect(s?.p95).toBeCloseTo(3.85);
  });
  it("handles none and one sample", () => {
    expect(summarize([])).toBeNull();
    expect(summarize([7])).toMatchObject({ mean: 7, median: 7, variance: 0, p95: 7, iqr: 0 });
  });
  it("keeps outliers and stays within the range", () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: 0, max: 1e6, noNaN: true }), { minLength: 1 }),
        (xs) => {
          const s = summarize(xs);
          expect(s?.count).toBe(xs.length);
          expect(s?.max).toBe(Math.max(...xs));
          const sorted = [...xs].sort((a, b) => a - b);
          expect(percentile(sorted, 0.3)).toBeLessThanOrEqual(percentile(sorted, 0.7));
        },
      ),
    );
  });
  it("never divides by zero or uses unreliable times", () => {
    const time = (median: number, isReliable = true) => ({ median, isReliable });
    expect(speedup(time(10), time(5))).toBe(2);
    expect(speedup(time(10), time(0))).toBeNull();
    expect(speedup(time(10), time(5, false))).toBeNull();
    expect(speedup(null, time(5))).toBeNull();
  });
});

describe("configuration", () => {
  it("offers valid presets for every problem", () => {
    for (const family of FAMILIES)
      for (const preset of Object.keys(PRESETS) as PresetId[]) {
        const c = presetConfig(family, preset);
        expect(configProblems(c), `${family.name}, ${preset}`).toEqual([]);
        expect(pointsOf(c).length).toBeGreaterThanOrEqual(4);
      }
  });
  it("lists the sizes", () => {
    const sizes = (patch: Partial<BenchmarkConfig>) =>
      pointsOf({ ...config, ...patch }).map((p) => p.size);
    expect(sizes({})).toEqual([10, 20, 30]);
    expect(sizes({ growth: "log", increment: 2, min: 100, max: 1000 })).toEqual([
      100, 200, 400, 800,
    ]);
    expect(sizes({ min: 5, max: 5 })).toEqual([5]);
  });
  it("refuses unsuitable settings with a reason", () => {
    const problem = (patch: Partial<BenchmarkConfig>) =>
      configProblems({ ...config, ...patch }).join(" ");
    expect(problem({})).toBe("");
    expect(problem({ min: 50, max: 20 })).toMatch(/above the largest/);
    expect(problem({ max: 9_000_000 })).toMatch(/use 10 to/);
    expect(problem({ cores: ["counting-sort"], distribution: "large-range" })).toMatch(/billion/);
    expect(problem({ cores: ["bfs"] })).toMatch(/does not belong/);
    expect(problem({ sweep: "density" })).toMatch(/Only graphs/);
    expect(
      problem({
        cores: ["bubble-sort"],
        min: 100_000,
        max: 200_000,
        increment: 10_000,
        trials: 50,
      }),
    ).toMatch(/limit is 5 minutes/);
    expect(problem({ min: 10, max: 200_000, increment: 1 })).toMatch(/more than 20 sizes/);
  });
  it("estimates more time for more work", () => {
    expect(estimateSeconds({ ...config, trials: 40 })).toBeGreaterThan(estimateSeconds(config));
  });
});

/** A clock that only moves while an algorithm runs, by a fixed time per reading. */
function fakeHooks(patch: Partial<EngineHooks> = {}): EngineHooks {
  let time = 0;
  return {
    now: () => (time += 1),
    resolution: 0.01,
    pause: async () => undefined,
    isCancelled: () => false,
    progress: () => undefined,
    ...patch,
  };
}

describe("engine", () => {
  it("takes the requested number of trials and separate operation counts", async () => {
    const seen: string[] = [];
    const result = await measurePoint(
      config,
      1,
      new Set(),
      fakeHooks({ progress: (p) => seen.push(`${p.phase} ${p.core}`) }),
    );
    expect(result).toHaveLength(2);
    for (const m of result ?? []) {
      expect(m).toMatchObject({
        status: "ok",
        size: 20,
        dimensions: { n: 20 },
        belowResolution: false,
      });
      expect(m.samples).toHaveLength(4);
      // The clock advances by 1 per batch, divided by the executions in it.
      for (const s of m.samples) expect(s).toBeCloseTo(1 / m.batch);
      expect(m.ops.comparisons).toBeGreaterThan(0);
    }
    // The algorithms take turns at going first.
    const timed = seen.filter((s) => s.startsWith("timing"));
    expect(timed[0]).not.toBe(timed[2]);
    expect(new Set(timed.slice(0, 2)).size).toBe(2);
  });
  it("marks times that the clock cannot resolve", async () => {
    const result = await measurePoint(
      config,
      0,
      new Set(),
      fakeHooks({ now: () => 0, resolution: 1 }),
    );
    expect(result?.every((m) => m.belowResolution)).toBe(true);
  });
  it("stops when it is cancelled", async () => {
    let calls = 0;
    const hooks = fakeHooks({ isCancelled: () => ++calls > 5 });
    expect(await measurePoint(config, 0, new Set(), hooks)).toBeNull();
  });
  it("reports algorithms that are left out", async () => {
    const result = await measurePoint(config, 0, new Set(["quick-last"]), fakeHooks());
    expect(result?.find((m) => m.core === "quick-last")?.status).toBe("skipped");
  });
  it("measures the step of the clock", () => {
    let t = 0;
    expect(measureResolution(() => Math.floor(t++ / 10) * 0.1)).toBeCloseTo(0.1);
  });
  it("works with the real clock", async () => {
    const now = () => performance.now();
    const result = await measurePoint(
      config,
      2,
      new Set(),
      fakeHooks({ now, resolution: measureResolution(now) }),
    );
    for (const m of result ?? []) expect(m.samples.every((s) => s > 0)).toBe(true);
  });
});

describe("worker and controller", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** A worker that runs on the same thread. `freeze` makes it stop answering. */
  function createFake(freeze?: (m: WorkerResponse) => boolean) {
    const workers: (WorkerLike & { terminated: boolean })[] = [];
    let time = 0;
    const create = () => {
      let frozen = false;
      const worker: (typeof workers)[number] = {
        terminated: false,
        onmessage: null,
        onerror: null,
        terminate() {
          this.terminated = true;
        },
        postMessage: (m: WorkerRequest) => void handle(m),
      };
      const handle = createWorkerLoop({
        now: () => (time += 1),
        pause: () => (frozen ? new Promise(() => undefined) : Promise.resolve()),
        post: (message) => {
          if (frozen) return;
          worker.onmessage?.(new MessageEvent("message", { data: message }));
          if (workers.length === 1 && freeze?.(message)) frozen = true;
        },
      });
      workers.push(worker);
      return worker;
    };
    return { create, workers };
  }
  function collect() {
    const measurements: Measurement[] = [];
    let finish: (outcome: string) => void;
    const finished = new Promise<string>((resolve) => (finish = resolve));
    const callbacks: RunCallbacks = {
      onProgress: () => undefined,
      onMeasurements: (m) => measurements.push(...m),
      onFinish: (outcome, message) => finish(message ?? outcome),
    };
    return { measurements, callbacks, finished };
  }

  it("runs an experiment to the end and stops the worker", async () => {
    const fake = createFake();
    const { measurements, callbacks, finished } = collect();
    runBenchmark("one", config, callbacks, fake.create);
    expect(await finished).toBe("complete");
    expect(measurements).toHaveLength(6);
    expect(fake.workers.map((w) => w.terminated)).toEqual([true]);
  });

  it("replaces a worker that hangs and leaves the slow algorithm out", async () => {
    const fake = createFake(
      (m) =>
        m.type === "PROGRESS" && m.point === 1 && m.core === "quick-last" && m.phase === "timing",
    );
    const { measurements, callbacks, finished } = collect();
    runBenchmark("two", config, callbacks, fake.create);
    await vi.advanceTimersByTimeAsync(config.timeout * 1000 + 100);
    expect(await finished).toBe("complete");
    expect(fake.workers).toHaveLength(2);
    const status = (core: string) =>
      measurements.filter((m) => m.core === core).map((m) => m.status);
    expect(status("merge-sort")).toEqual(["ok", "ok", "ok"]);
    expect(status("quick-last")).toEqual(["ok", "timeout", "skipped"]);
  });

  it("cancels, even when the worker no longer answers", async () => {
    const fake = createFake((m) => m.type === "PROGRESS" && m.phase === "timing");
    const { callbacks, finished } = collect();
    const run = runBenchmark("three", config, callbacks, fake.create);
    await vi.advanceTimersByTimeAsync(10);
    run.cancel();
    await vi.advanceTimersByTimeAsync(400);
    expect(await finished).toBe("cancelled");
    expect(fake.workers[0]?.terminated).toBe(true);
  });

  it("ignores answers about another experiment and reports nothing after disposal", async () => {
    const fake = createFake();
    const { measurements, callbacks } = collect();
    const run = runBenchmark("four", config, callbacks, fake.create);
    fake.workers[0]?.onmessage?.(
      new MessageEvent("message", {
        data: { type: "COMPLETE", experimentId: "old", cancelled: false } satisfies WorkerResponse,
      }),
    );
    expect(fake.workers[0]?.terminated).toBe(false);
    run.dispose();
    const before = measurements.length;
    await vi.advanceTimersByTimeAsync(100);
    expect(measurements).toHaveLength(before);
    expect(fake.workers[0]?.terminated).toBe(true);
  });

  it("reports unreadable messages and invalid configurations as errors", async () => {
    const posted: WorkerResponse[] = [];
    const handle = createWorkerLoop({
      post: (m) => posted.push(m),
      now: () => 0,
      pause: async () => undefined,
    });
    await handle({ type: "NONSENSE" });
    await handle({
      type: "INITIALIZE",
      experimentId: "x",
      config: { ...config, min: 99, max: 20 },
    });
    expect(posted.map((m) => m.type)).toEqual(["ERROR", "ERROR"]);
  });
});

describe("growth of the measurements", () => {
  const xs = [100, 200, 400, 800, 1600];
  it.each(CURVES.filter((c) => c.id !== "2n"))("recognizes $label", ({ id, f }) => {
    expect(closestCurve(xs.map((x) => ({ x, y: 3 * f(x) })))?.id).toBe(id);
  });
  it("finds exponents", () => {
    const square = xs.map((x) => ({ x, y: 0.5 * x ** 2 }));
    expect(growthExponent(square)).toBeCloseTo(2);
    expect(doublings(square).map((d) => d.ratio)).toEqual([4, 4, 4, 4]);
    expect(doublings(square)[0]?.exponent).toBeCloseTo(2);
    expect(growthExponent(square.slice(0, 2))).toBeNull();
    expect(closestCurve(square.slice(0, 3))).toBeNull();
  });
  it("meets the largest measurement", () => {
    const line = normalize(
      [
        { x: 1, y: 9 },
        { x: 10, y: 50 },
      ],
      (x) => x,
    );
    expect(line).toEqual([
      { x: 1, y: 5 },
      { x: 10, y: 50 },
    ]);
  });
});
