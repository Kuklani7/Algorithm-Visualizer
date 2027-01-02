/** Messages of the counterexample worker. Inputs are typed by the fields of each problem. */
import { z } from "zod";
import type { Values } from "@/types/input";
import { METHODS, SEARCH_LIMITS, type Method, type SearchOptions } from "./search";

const methods = Object.keys(METHODS) as [Method, ...Method[]];
const limited = ({ min, max }: { readonly min: number; readonly max: number }) =>
  z.number().int().min(min).max(max);

export const optionsSchema = z.object({
  method: z.enum(methods),
  seed: z.number().int().min(0).max(999_999),
  maxAttempts: limited(SEARCH_LIMITS.attempts),
  maxSize: z.number().int().min(1).max(100),
  seconds: limited(SEARCH_LIMITS.seconds),
  wanted: limited(SEARCH_LIMITS.wanted),
}) satisfies z.ZodType<SearchOptions>;

export const requestSchema = z.object({
  type: z.literal("START"),
  runId: z.string().max(80),
  problem: z.string().max(40),
  strategy: z.string().max(40),
  options: optionsSchema,
});
export type SearchRequest = z.infer<typeof requestSchema>;

/** Every input has been checked against the fields of its problem before it is posted. */
const values = z.custom<Values>((v) => typeof v === "object" && v !== null);
const progress = {
  runId: z.string(),
  tested: z.number().int().min(0),
  valid: z.number().int().min(0),
  found: z.array(values).max(SEARCH_LIMITS.wanted.max),
};
export const responseSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("PROGRESS"), ...progress }),
  z.object({
    type: z.literal("COMPLETE"),
    ...progress,
    reason: z.enum(["found", "attempts", "time", "exhausted", "cancelled"]),
  }),
  z.object({ type: z.literal("ERROR"), runId: z.string(), message: z.string() }),
]);
export type SearchResponse = z.infer<typeof responseSchema>;
