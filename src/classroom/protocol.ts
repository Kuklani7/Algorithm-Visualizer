/** Messages of a classroom. Everything that arrives is checked, whoever sent it. */
import { z } from "zod";
import { sessionSchema } from "@/session/schema";

export const ROOM = {
  codeLength: 6,
  participants: 200,
  name: 24,
  options: 6,
  /** A room ends by itself. */
  lifetimeMs: 3 * 60 * 60_000,
  /** Students report this often, and count as gone after missing three reports. */
  pingMs: 15_000,
} as const;
/** Without characters that are easy to confuse. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

const id = z.string().min(8).max(60);
const short = z.string().min(1).max(160);

export const questionSchema = z.object({
  id,
  prompt: z.string().min(1).max(300),
  options: z.array(short).min(2).max(ROOM.options),
  isOpen: z.boolean(),
  /** Only sent after the leader has shown the result, so nobody can look it up before. */
  result: z
    .object({
      correct: z.number().int().min(0).max(ROOM.options).nullable(),
      counts: z.array(z.number().int().min(0)).max(ROOM.options),
    })
    .nullable(),
});
export type RoomQuestion = z.infer<typeof questionSchema>;

export const roomStateSchema = z.object({
  type: z.literal("state"),
  host: id,
  /** Grows with every message. Older messages that arrive late are ignored. */
  seq: z.number().int().min(0),
  endsAt: z.number().int(),
  isPlaying: z.boolean(),
  session: sessionSchema.refine((s) => s.kind === "playground").nullable(),
  question: questionSchema.nullable(),
});
export type RoomState = z.infer<typeof roomStateSchema>;

export const messageSchema = z.discriminatedUnion("type", [
  roomStateSchema,
  z.object({ type: z.literal("end"), host: id }),
  z.object({ type: z.literal("hello"), id, name: z.string().trim().min(1).max(ROOM.name) }),
  z.object({
    type: z.literal("answer"),
    id,
    question: id,
    option: z.number().int().min(0).max(ROOM.options),
  }),
  z.object({ type: z.literal("leave"), id }),
]);
export type RoomMessage = z.infer<typeof messageSchema>;

export function createCode(random: (length: number) => Uint8Array): string {
  // Bytes above the last full round are dropped, so that every character is equally likely.
  const limit = 256 - (256 % ALPHABET.length);
  let code = "";
  while (code.length < ROOM.codeLength)
    for (const byte of random(16))
      if (byte < limit && code.length < ROOM.codeLength) code += ALPHABET[byte % ALPHABET.length];
  return code;
}
/** "abc-def" and "ABC DEF" are the same room. Returns null when it cannot be a code. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, "");
  return code.length === ROOM.codeLength && [...code].every((c) => ALPHABET.includes(c))
    ? code
    : null;
}
