import { z } from "zod";
import { toCsv } from "@/storage/files";
import { configProblems, configSchema, coresOf } from "./config";
import { getFamily } from "./families";
import { measurementSchema, type Measurement } from "./protocol";
import { summarize, type Statistics } from "./statistics";
import { OPS, type OpKey } from "./types";

export const EXPERIMENT_VERSION = 1;
export const MAX_NAME_LENGTH = 80;

export const experimentSchema = z.object({
  version: z.literal(EXPERIMENT_VERSION),
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(MAX_NAME_LENGTH),
  createdAt: z.iso.datetime(),
  config: configSchema,
  status: z.enum(["complete", "cancelled"]),
  /** What the times depend on besides the algorithms. */
  environment: z.object({
    browser: z.string().max(300),
    processors: z.number().int().min(0).max(4096),
    resolution: z.number().nonnegative(),
  }),
  measurements: z.array(measurementSchema).max(500),
});
export type Experiment = z.infer<typeof experimentSchema>;

/** Checks an experiment from a file or an older version of the app. */
export function parseExperiment(value: unknown): Experiment | null {
  const parsed = experimentSchema.safeParse(value);
  if (!parsed.success) return null;
  const { config } = parsed.data;
  return getFamily(config.family) && coresOf(config).length === config.cores.length
    ? parsed.data
    : null;
}

export function importExperiment(text: string): Experiment {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  const experiment = parseExperiment(value);
  if (!experiment) throw new Error("This file is not an AlgoScope experiment.");
  return experiment;
}

export const exportJson = (experiment: Experiment): string => JSON.stringify(experiment, null, 2);

export function createExperiment(
  parts: Pick<Experiment, "config" | "status" | "environment" | "measurements">,
  now: Date,
  id: string,
): Experiment {
  const family = getFamily(parts.config.family);
  const time = now.toISOString();
  return {
    version: EXPERIMENT_VERSION,
    id,
    name: `${family?.name ?? "Benchmark"}, ${time.slice(0, 10)} ${time.slice(11, 16)} UTC`,
    createdAt: time,
    ...parts,
  };
}

export interface Row {
  readonly core: string;
  readonly name: string;
  readonly measurement: Measurement;
  readonly statistics: Statistics | null;
  readonly isReliable: boolean;
}

/** One row per algorithm and size, in a fixed order. */
export function rowsOf({
  config,
  measurements,
}: Pick<Experiment, "config" | "measurements">): Row[] {
  return coresOf(config).flatMap((core) =>
    measurements
      .filter((m) => m.core === core.id)
      .sort((a, b) => a.point - b.point)
      .map((measurement) => ({
        core: core.id,
        name: core.name,
        measurement,
        statistics: summarize(measurement.samples),
        isReliable:
          measurement.status === "ok" &&
          !measurement.belowResolution &&
          measurement.samples.length > 0,
      })),
  );
}

export function exportCsv(experiment: Experiment): string {
  const family = getFamily(experiment.config.family);
  const keys: readonly OpKey[] = family?.metrics ?? [];
  const dimensions = [
    ...new Set(experiment.measurements.flatMap((m) => Object.keys(m.dimensions))),
  ];
  const header = [
    "experiment",
    "problem",
    "data",
    "seed",
    "algorithm",
    "size",
    ...dimensions,
    "status",
    "trials",
    "runs per batch",
    "below clock resolution",
    ...["median", "mean", "min", "max", "standard deviation", "p25", "p75", "p95"].map(
      (k) => `${k} (ms)`,
    ),
    ...keys.map((k) => OPS[k].toLowerCase()),
  ];
  return toCsv([
    header,
    ...rowsOf(experiment).map(({ name, measurement: m, statistics: s }) => [
      experiment.name,
      family?.name ?? "",
      experiment.config.distribution,
      experiment.config.seed,
      name,
      m.size,
      ...dimensions.map((d) => m.dimensions[d] ?? ""),
      m.status,
      m.samples.length,
      m.batch,
      m.belowResolution ? "yes" : "no",
      ...(s
        ? [s.median, s.mean, s.min, s.max, s.deviation, s.p25, s.p75, s.p95]
        : ["", "", "", "", "", "", "", ""]),
      ...keys.map((k) => m.ops[k] ?? ""),
    ]),
  ]);
}

/** Whether two experiments can be shown against each other. Times need the same data. */
export function comparisonProblem(a: Experiment, b: Experiment): string | null {
  if (a.config.family !== b.config.family) return "They measured different problems.";
  if (a.config.sweep !== b.config.sweep) return "One grows in size and the other in density.";
  if (a.config.distribution !== b.config.distribution) return "They used different kinds of data.";
  if (
    a.config.sweep === "size" &&
    getFamily(a.config.family)?.hasDensity &&
    a.config.density !== b.config.density
  )
    return "Their graphs have different densities.";
  return null;
}
export const canRerun = (e: Experiment) => configProblems(e.config).length === 0;
