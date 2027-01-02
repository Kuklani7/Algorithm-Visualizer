/** Messages between the page and the benchmark worker. Both sides check what they receive. */
import { z } from "zod";
import { configSchema } from "./config";
import { OPS, type OpKey } from "./types";

const opKeys = Object.keys(OPS) as [OpKey, ...OpKey[]];

export const measurementSchema = z.object({
  core: z.string().max(40),
  /** Position in the list of sizes. */
  point: z.number().int().min(0).max(100),
  size: z.number().int().positive(),
  dimensions: z.record(z.string().max(20), z.number()),
  status: z.enum(["ok", "timeout", "skipped", "wrong", "error"]),
  /** Milliseconds of one execution, one value per trial, in the order they were taken. */
  samples: z.array(z.number().nonnegative()).max(200),
  /** Executions per timed batch. */
  batch: z.number().int().positive(),
  /** The batch was too short for the clock, so the times cannot be relied on. */
  belowResolution: z.boolean(),
  ops: z.partialRecord(z.enum(opKeys), z.number().nonnegative()),
  message: z.string().max(300).optional(),
});
export type Measurement = z.infer<typeof measurementSchema>;

const id = { experimentId: z.string().max(80) };

export const requestSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("INITIALIZE"), ...id, config: configSchema }),
  z.object({
    type: z.literal("START"),
    ...id,
    /** First size to measure. Later than 0 when a worker had to be replaced. */
    from: z.number().int().min(0),
    /** Algorithms that are left out because they ran out of time. */
    excluded: z.array(z.string()),
  }),
  z.object({ type: z.literal("CANCEL"), ...id }),
]);
export type WorkerRequest = z.infer<typeof requestSchema>;

export const responseSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("READY"),
    ...id,
    /** Smallest step of the clock in milliseconds. */
    resolution: z.number().nonnegative(),
  }),
  z.object({
    type: z.literal("PROGRESS"),
    ...id,
    core: z.string(),
    point: z.number().int().min(0),
    phase: z.enum(["preparing", "counting", "warming up", "timing"]),
    done: z.number().int().min(0),
    total: z.number().int().min(0),
  }),
  z.object({
    type: z.literal("RESULT"),
    ...id,
    point: z.number().int().min(0),
    measurements: z.array(measurementSchema),
  }),
  z.object({ type: z.literal("COMPLETE"), ...id, cancelled: z.boolean() }),
  z.object({ type: z.literal("ERROR"), ...id, message: z.string() }),
]);
export type WorkerResponse = z.infer<typeof responseSchema>;
