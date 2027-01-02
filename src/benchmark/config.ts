import { z } from "zod";
import { FAMILIES, getFamily } from "./families";
import type { Core, Dimensions, Family } from "./types";

export const LIMITS = {
  points: 20,
  algorithms: 6,
  trials: { min: 1, max: 50 },
  warmups: { min: 0, max: 20 },
  timeout: { min: 1, max: 60 },
  /** Estimated seconds above which a run is refused. */
  workload: 300,
} as const;

export const configSchema = z.object({
  family: z.string().max(40),
  cores: z.array(z.string().max(40)).min(1).max(LIMITS.algorithms),
  distribution: z.string().max(40),
  /** What grows along the horizontal axis. */
  sweep: z.enum(["size", "density"]),
  min: z.number().int().positive(),
  max: z.number().int().positive(),
  growth: z.enum(["linear", "log"]),
  /** Added to the size (linear) or multiplied with it (log). */
  increment: z.number().positive(),
  /** Share of all possible edges. Used when the size grows. */
  density: z.number().min(0).max(1),
  trials: z.number().int().min(LIMITS.trials.min).max(LIMITS.trials.max),
  warmups: z.number().int().min(LIMITS.warmups.min).max(LIMITS.warmups.max),
  seed: z.number().int().min(0).max(999_999),
  /** Seconds that one timed batch may take. */
  timeout: z.number().min(LIMITS.timeout.min).max(LIMITS.timeout.max),
});
export type BenchmarkConfig = z.infer<typeof configSchema>;

export interface Point {
  readonly size: number;
  readonly density: number;
}
const DENSITIES = [0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1];

/** The measured points, in ascending order. Stops after the allowed number. */
export function pointsOf(config: BenchmarkConfig): Point[] {
  if (config.sweep === "density")
    return DENSITIES.map((density) => ({ size: config.max, density }));
  const points: Point[] = [];
  let size = config.min;
  while (size <= config.max && points.length <= LIMITS.points) {
    points.push({ size, density: config.density });
    const next =
      config.growth === "linear" ? size + config.increment : Math.round(size * config.increment);
    if (next <= size) break;
    size = Math.round(next);
  }
  return points;
}

export const PRESETS = {
  quick: { label: "Quick", trials: 5, warmups: 2, points: 5, scale: 1, timeout: 5 },
  standard: { label: "Standard", trials: 15, warmups: 5, points: 6, scale: 2, timeout: 10 },
  detailed: { label: "Detailed", trials: 30, warmups: 10, points: 8, scale: 3, timeout: 20 },
} as const;
export type PresetId = keyof typeof PRESETS;

export function presetConfig(family: Family, preset: PresetId, before?: BenchmarkConfig) {
  const { trials, warmups, points, scale, timeout } = PRESETS[preset];
  const isSame = before?.family === family.id;
  const min = family.quick.from;
  const wanted = Math.min(family.size.max, family.quick.to * scale);
  const increment = Math.max(1, Math.round((wanted - min) / (points - 1)));
  const distribution = isSame ? before.distribution : (family.distributions[0]?.id ?? "");
  return {
    family: family.id,
    cores: isSame
      ? before.cores
      : family.cores
          .filter((c) => !c.unsupported?.[distribution] && !isTooLarge(c, min))
          .slice(0, 3)
          .map((c) => c.id),
    distribution,
    sweep: isSame ? before.sweep : "size",
    min,
    max: min + increment * (points - 1),
    growth: "linear",
    increment,
    density: isSame ? before.density : 0.05,
    trials,
    warmups,
    seed: isSame ? before.seed : 1,
    timeout,
  } satisfies BenchmarkConfig;
}

export function defaultConfig(): BenchmarkConfig {
  const [family] = FAMILIES;
  if (!family) throw new Error("There is nothing to benchmark.");
  return presetConfig(family, "quick");
}

export function coresOf(config: BenchmarkConfig): Core<unknown>[] {
  const family = getFamily(config.family);
  return config.cores.flatMap((id) => family?.cores.find((c) => c.id === id) ?? []);
}

/** Whether an algorithm is left out at a size because it has a lower limit than its family. */
export const isTooLarge = (core: Core<unknown>, size: number) =>
  core.maxSize !== undefined && size > core.maxSize;

/** Everything that prevents a run, as sentences for the user. */
export function configProblems(config: BenchmarkConfig): string[] {
  const family = getFamily(config.family);
  if (!family) return ["Choose a problem."];
  const problems: string[] = [];
  const { min, max } = family.size;
  const size = family.sizeName.toLowerCase();
  if (config.cores.length === 0) problems.push("Choose at least one algorithm.");
  if (
    coresOf(config).length !== config.cores.length ||
    new Set(config.cores).size !== config.cores.length
  )
    problems.push("One of the algorithms does not belong to this problem.");
  if (config.cores.length > LIMITS.algorithms)
    problems.push(`Choose at most ${LIMITS.algorithms} algorithms.`);
  if (!family.distributions.some((d) => d.id === config.distribution))
    problems.push("Choose the kind of data.");
  if (config.sweep === "density" && !family.hasDensity)
    problems.push("Only graphs have a density that can grow.");
  if (config.min < min || config.max > max)
    problems.push(`${family.sizeName}: use ${min} to ${max.toLocaleString("en")}.`);
  if (config.sweep === "size") {
    if (config.min > config.max) problems.push(`The smallest ${size} is above the largest.`);
    if (config.growth === "log" && config.increment < 1.2)
      problems.push("Multiply by at least 1.2 so that the sizes grow.");
    if (pointsOf(config).length > LIMITS.points)
      problems.push(
        `This gives more than ${LIMITS.points} sizes. Use a larger increment or a smaller range.`,
      );
  }
  for (const core of coresOf(config)) {
    const reason = core.unsupported?.[config.distribution];
    if (reason) problems.push(`${core.name} cannot be used with this data. ${reason}`);
    else if (isTooLarge(core, config.sweep === "density" ? config.max : config.min))
      problems.push(`${core.name} is limited to ${core.maxSize}, below the sizes chosen here.`);
  }
  if (problems.length === 0) {
    const seconds = estimateSeconds(config);
    if (seconds > LIMITS.workload)
      problems.push(
        `This would take roughly ${formatDuration(seconds)}. The limit is ${formatDuration(LIMITS.workload)}. Use smaller sizes, fewer trials or leave out the slowest algorithm.`,
      );
  }
  return problems;
}

/** A rough time per unit of the leading term. Real machines differ by a factor of a few. */
const NANOSECONDS_PER_UNIT = 4;
/** Short runs are repeated until a batch takes about this long. */
export const MIN_BATCH_MS = 2;

export function estimateSeconds(config: BenchmarkConfig): number {
  const family = getFamily(config.family);
  if (!family) return 0;
  const runs = config.trials + config.warmups;
  let ms = 0;
  for (const { size, density } of pointsOf(config)) {
    const d: Dimensions = family.expect(size, { ...config, density });
    for (const core of coresOf(config)) {
      if (isTooLarge(core, size)) continue;
      const one = Math.min(
        config.timeout * 1000,
        (core.growth(d, config.distribution) * NANOSECONDS_PER_UNIT) / 1e6,
      );
      ms += Math.max(MIN_BATCH_MS, one) * runs + 2 * one;
    }
  }
  return ms / 1000;
}

export function formatDuration(seconds: number): string {
  if (seconds < 1) return "less than a second";
  if (seconds < 90)
    return `${Math.round(seconds)} ${Math.round(seconds) === 1 ? "second" : "seconds"}`;
  return `${Math.round(seconds / 60)} minutes`;
}
