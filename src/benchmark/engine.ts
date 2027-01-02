/**
 * Takes the measurements. Runs in a worker, and in tests with a fake clock.
 *
 * Only the algorithm itself is inside the timed section. Inputs are generated, copied and
 * checked outside of it, and operations are counted in a separate execution.
 */
import { isTooLarge, MIN_BATCH_MS, pointsOf, coresOf, type BenchmarkConfig } from "./config";
import { getFamily } from "./families";
import type { Measurement, WorkerResponse } from "./protocol";
import { createOps, type Core, type Family } from "./types";

export interface EngineHooks {
  /** Milliseconds from any starting point, e.g. `performance.now`. */
  readonly now: () => number;
  readonly resolution: number;
  /** Called before each execution. Gives the worker a chance to receive messages. */
  readonly pause: () => Promise<void>;
  readonly isCancelled: () => boolean;
  readonly progress: (
    p: Omit<Extract<WorkerResponse, { type: "PROGRESS" }>, "type" | "experimentId">,
  ) => void;
}

const MAX_BATCH = 20_000;
/** Copies that are prepared for one batch hold at most this many numbers together. */
const MAX_COPIED = 4_000_000;
/** A batch has to last this many clock steps to be trusted. */
export const RELIABLE_STEPS = 20;

/** Smallest difference the clock shows. Browsers round it for security. */
export function measureResolution(now: () => number): number {
  let smallest = Infinity;
  for (let i = 0; i < 20; i++) {
    const start = now();
    let next = now();
    for (let spins = 0; next === start && spins < 5_000_000; spins++) next = now();
    if (next > start) smallest = Math.min(smallest, next - start);
  }
  return Number.isFinite(smallest) ? smallest : 1;
}

/** Results are kept here so that the compiler cannot remove work whose result is unused. */
let sink: unknown;
export const lastOutput = () => sink;

function timeBatch(
  family: Family,
  core: Core<unknown>,
  data: unknown,
  batch: number,
  now: () => number,
): number {
  const inputs = Array.from({ length: batch }, () => family.copy(data));
  const start = now();
  for (const input of inputs) sink = core.run(input, null);
  return now() - start;
}

interface Running {
  readonly core: Core<unknown>;
  readonly ops: Measurement["ops"];
  readonly digest: string;
  batch: number;
  belowResolution: boolean;
  readonly samples: number[];
}

/** Measures every algorithm at one size. Returns null when it was cancelled. */
export async function measurePoint(
  config: BenchmarkConfig,
  index: number,
  excluded: ReadonlySet<string>,
  hooks: EngineHooks,
): Promise<Measurement[] | null> {
  const family = getFamily(config.family);
  const point = pointsOf(config)[index];
  if (!family || !point) throw new Error("This benchmark does not exist.");
  const { now, resolution, progress } = hooks;
  const selected = coresOf(config);
  const cores = selected.filter((c) => !isTooLarge(c, point.size) && !excluded.has(c.id));
  const total = cores.length * (1 + config.warmups + config.trials);
  let done = 0;
  const report = (core: Core<unknown>, phase: Parameters<typeof progress>[0]["phase"]) =>
    progress({ core: core.id, point: index, phase, done, total });

  if (cores[0]) report(cores[0], "preparing");
  const data = family.generate(point.size, { ...config, density: point.density });
  const dimensions = { ...family.dimensions(data) };
  const empty = {
    point: index,
    size: point.size,
    dimensions,
    samples: [],
    batch: 1,
    belowResolution: false,
    ops: {},
  };

  const running: Running[] = [];
  const failed: Measurement[] = [];
  for (const core of cores) {
    await hooks.pause();
    if (hooks.isCancelled()) return null;
    report(core, "counting");
    try {
      const counted = createOps();
      const output = core.run(family.copy(data), counted);
      running.push({
        core,
        digest: family.digest(output, data, core.id),
        ops: Object.fromEntries(
          family.metrics.flatMap((key) => (counted[key] > 0 ? [[key, counted[key]]] : [])),
        ),
        batch: 1,
        belowResolution: false,
        samples: [],
      });
      done++;
    } catch (error) {
      failed.push({
        ...empty,
        core: core.id,
        status: "error",
        message: error instanceof Error ? error.message.slice(0, 300) : "The algorithm failed.",
      });
    }
  }

  // Batches long enough for the clock, with room for code that gets faster as it is compiled.
  const wanted = Math.max(MIN_BATCH_MS, 2 * resolution * RELIABLE_STEPS);
  const most =
    family.copy(data) !== data
      ? Math.max(1, Math.min(MAX_BATCH, Math.floor(MAX_COPIED / point.size)))
      : MAX_BATCH;
  for (const r of running) {
    report(r.core, "warming up");
    for (let elapsed = 0; r.batch < most;) {
      await hooks.pause();
      if (hooks.isCancelled()) return null;
      elapsed = timeBatch(family, r.core, data, r.batch, now);
      if (elapsed >= wanted) break;
      const factor = elapsed > 0 ? Math.min(10, (1.3 * wanted) / elapsed) : 10;
      r.batch = Math.min(most, Math.ceil(r.batch * Math.max(1.5, factor)));
    }
  }

  // Warm-ups and trials take turns. Each round starts with another algorithm, so that none
  // of them always runs first or right after the same neighbor.
  for (let round = 0; round < config.warmups + config.trials; round++) {
    const isWarmup = round < config.warmups;
    for (let k = 0; k < running.length; k++) {
      const r = running[(k + round + index) % running.length];
      if (!r) continue;
      await hooks.pause();
      if (hooks.isCancelled()) return null;
      report(r.core, isWarmup ? "warming up" : "timing");
      const elapsed = timeBatch(family, r.core, data, r.batch, now);
      // Until the trials start, a batch that has become too short is enlarged.
      if (isWarmup && elapsed < wanted)
        r.batch = Math.min(
          most,
          Math.ceil(r.batch * Math.min(10, wanted / Math.max(elapsed, 1e-9))),
        );
      if (!isWarmup) {
        r.samples.push(elapsed / r.batch);
        if (elapsed < resolution * RELIABLE_STEPS) r.belowResolution = true;
      }
      done++;
    }
  }

  const agreed = running[0]?.digest;
  const measured = running.map((r): Measurement => {
    const isWrong = r.digest.startsWith("wrong") || r.digest !== agreed;
    return {
      ...empty,
      core: r.core.id,
      status: isWrong ? "wrong" : "ok",
      samples: r.samples,
      batch: r.batch,
      belowResolution: r.belowResolution,
      ops: r.ops,
      ...(isWrong && { message: `The answers do not agree: ${r.digest}, ${agreed}.` }),
    };
  });
  const skipped = selected
    .filter((c) => isTooLarge(c, point.size) || excluded.has(c.id))
    .map((c): Measurement => ({
      ...empty,
      core: c.id,
      status: "skipped",
      message: isTooLarge(c, point.size)
        ? `${c.name} is limited to ${c.maxSize}.`
        : `${c.name} ran out of time at a smaller size.`,
    }));
  return [...measured, ...failed, ...skipped];
}
