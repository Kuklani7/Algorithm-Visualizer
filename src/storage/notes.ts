import { z } from "zod";
import { algorithmIdSchema, sessionSchema, type SharedNote } from "@/session/schema";
import { createCollection } from "./collection";

export const MAX_NOTE_LENGTH = 2000;

export const NOTE_KINDS = {
  algorithm: "Algorithm",
  step: "Step",
  vertex: "Vertex",
  edge: "Edge",
  position: "Array position",
  cell: "Table cell",
  counterexample: "Counterexample",
} as const;
export type NoteKind = keyof typeof NOTE_KINDS;

export const noteSchema = z.object({
  id: z.string().min(1).max(80),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  version: z.literal(1),
  kind: z.enum(Object.keys(NOTE_KINDS) as NoteKind[]),
  /** What the note is about, as people see it: "Vertex C" or "Step 12: Dequeue". */
  label: z.string().min(1).max(120),
  algorithm: algorithmIdSchema.nullable(),
  step: z.number().int().min(0).max(100_000).nullable(),
  /** May be empty for a bookmark. */
  text: z.string().max(MAX_NOTE_LENGTH),
  /** Reopens the input that the note was written for. */
  session: sessionSchema.nullable(),
});
export type Note = z.infer<typeof noteSchema>;

export const notes = createCollection<Note>("notes", noteSchema);

export function findNotes(items: readonly Note[], query: string): Note[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((n) => {
    const text = `${NOTE_KINDS[n.kind]} ${n.label} ${n.algorithm ?? ""} ${n.text}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
export const toShared = ({ label, text, step }: Note): SharedNote => ({ label, text, step });
export const exportNotes = (items: readonly Note[]): string =>
  JSON.stringify({ format: "algoscope-notes", version: 1, notes: items }, null, 2);
