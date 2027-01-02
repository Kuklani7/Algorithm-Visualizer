/** What the tutor panel and the server send each other. Shared by both, so without secrets. */
import { z } from "zod";
import { algorithmIdSchema } from "@/session/schema";

export const TUTOR_LIMITS = {
  question: 600,
  input: 3000,
  turns: 8,
  answer: 6000,
  body: 40_000,
} as const;

export const tutorRequestSchema = z.object({
  algorithm: algorithmIdSchema,
  /** The input as text. It is the only thing from the user's data that is sent. */
  input: z.string().max(TUTOR_LIMITS.input),
  step: z.object({
    number: z.number().int().min(1).max(100_000),
    total: z.number().int().min(1).max(100_000),
    op: z.string().max(200),
    text: z.string().max(2000),
    variables: z.string().max(1000),
  }),
  /** Earlier turns, oldest first. The last one is the new question. */
  messages: z
    .array(
      z.discriminatedUnion("role", [
        z.object({
          role: z.literal("user"),
          text: z.string().trim().min(1).max(TUTOR_LIMITS.question),
        }),
        z.object({ role: z.literal("tutor"), text: z.string().min(1).max(TUTOR_LIMITS.answer) }),
      ]),
    )
    .min(1)
    .max(TUTOR_LIMITS.turns)
    .refine((m) => m.every((x, i) => (x.role === "user") === (i % 2 === 0)) && m.length % 2 === 1, {
      message: "Questions and answers have to alternate.",
    }),
  accessCode: z.string().max(100).optional(),
});
export type TutorRequest = z.infer<typeof tutorRequestSchema>;
export type TutorMessage = TutorRequest["messages"][number];

/** The answer arrives as one JSON object per line. */
export const tutorEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string() }),
  z.object({ type: z.literal("end"), isCut: z.boolean() }),
  z.object({ type: z.literal("problem"), message: z.string() }),
]);
export type TutorEvent = z.infer<typeof tutorEventSchema>;
export const encodeEvent = (event: TutorEvent): string => `${JSON.stringify(event)}\n`;

export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<TutorEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      rest += decoder.decode(value, { stream: !done });
      const lines = rest.split("\n");
      rest = done ? "" : (lines.pop() ?? "");
      for (const line of lines) if (line.trim()) yield tutorEventSchema.parse(JSON.parse(line));
      if (done) return;
    }
  } finally {
    reader.releaseLock();
  }
}
