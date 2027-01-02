/**
 * What can be shared, saved and reopened. A session holds inputs and settings, never an
 * execution: that is computed again when it is opened.
 */
import { z } from "zod";
import { isAlgorithmId, type AlgorithmId } from "@/algorithms/catalog";
import { configSchema } from "@/benchmark/config";
import { PLAYBACK_SPEEDS, type PlaybackSpeed } from "@/engine/playback";
import { exerciseSchema } from "@/exercises/schema";
import { SessionError } from "./values";

export const SESSION_VERSION = 1;

const id = z.string().min(1).max(60);
const values = z.record(z.string().max(40), z.unknown());
export const algorithmIdSchema = z.custom<AlgorithmId>(isAlgorithmId, "Unknown algorithm");
const speed = z.custom<PlaybackSpeed>((x) => PLAYBACK_SPEEDS.some((s) => s === x));

/** Notes are only part of a session when someone chose to include them. */
export const sharedNoteSchema = z.object({
  label: z.string().max(120),
  text: z.string().max(2000),
  step: z.number().int().min(0).max(100_000).nullable(),
});
export type SharedNote = z.infer<typeof sharedNoteSchema>;

const common = {
  v: z.literal(SESSION_VERSION),
  title: z.string().max(80).optional(),
  notes: z.array(sharedNoteSchema).max(50).optional(),
};

export const sessionSchema = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("playground"),
    algorithm: algorithmIdSchema,
    values,
    step: z.number().int().min(0).max(100_000),
    speed: speed.optional(),
    /** Opens in presentation mode. */
    present: z.boolean().optional(),
  }),
  z.object({
    ...common,
    kind: z.literal("comparison"),
    group: id,
    lanes: z.array(id).min(1).max(8),
    values,
    step: z.number().int().min(0).max(100_000).optional(),
  }),
  z.object({
    ...common,
    kind: z.literal("counterexample"),
    problem: id,
    strategy: id,
    values,
  }),
  z.object({ ...common, kind: z.literal("benchmark"), config: configSchema }),
  z.object({ ...common, kind: z.literal("exercise"), exercise: exerciseSchema }),
]);
export type Session = z.infer<typeof sessionSchema>;
export type SessionKind = Session["kind"];
export type SessionOf<K extends SessionKind> = Extract<Session, { kind: K }>;
export type PlaygroundSession = SessionOf<"playground">;

export function parseSession(data: unknown): Session {
  const version = z.object({ v: z.number() }).safeParse(data);
  if (!version.success) throw new SessionError("This is not an AlgoScope session.");
  if (version.data.v > SESSION_VERSION)
    throw new SessionError(
      "This session was made with a newer version of AlgoScope. Reload the page and try again.",
    );
  const result = sessionSchema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new SessionError(
      issue?.message === "Unknown algorithm"
        ? "This session uses an algorithm that does not exist here."
        : `This session is damaged${issue?.path.length ? `: "${issue.path.join(".")}" is not valid` : ""}.`,
    );
  }
  return result.data;
}
