import { z } from "zod";
import { sessionSchema, type Session } from "@/session/schema";
import { SessionError } from "@/session/values";
import { createCollection, newRecord } from "./collection";
import * as database from "./database";

export const WORKSPACE_LIMITS = { name: 80, tag: 24, tags: 8, file: 200 } as const;

const record = {
  id: z.string().min(1).max(80),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
};
export const workspaceSchema = z.object({
  ...record,
  version: z.literal(1),
  name: z.string().trim().min(1).max(WORKSPACE_LIMITS.name),
  tags: z.array(z.string().trim().min(1).max(WORKSPACE_LIMITS.tag)).max(WORKSPACE_LIMITS.tags),
  isFavorite: z.boolean(),
  session: sessionSchema,
});
export type SavedWorkspace = z.infer<typeof workspaceSchema>;

export const workspaces = createCollection<SavedWorkspace>("workspaces", workspaceSchema);

export const createWorkspace = (name: string, session: Session): SavedWorkspace => ({
  ...newRecord(),
  version: 1,
  name: name.trim().slice(0, WORKSPACE_LIMITS.name) || "Untitled workspace",
  tags: [],
  isFavorite: false,
  session,
});

export const readTags = (text: string): string[] =>
  [...new Set(text.split(",").map((t) => t.trim().slice(0, WORKSPACE_LIMITS.tag)))]
    .filter(Boolean)
    .slice(0, WORKSPACE_LIMITS.tags);

export type WorkspaceOrder = "modified" | "created" | "name";
export function findWorkspaces(
  items: readonly SavedWorkspace[],
  { query, order, onlyFavorites }: { query: string; order: WorkspaceOrder; onlyFavorites: boolean },
): SavedWorkspace[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return items
    .filter((w) => {
      const text = `${w.name} ${w.tags.join(" ")} ${subjectOf(w.session)}`.toLowerCase();
      return (!onlyFavorites || w.isFavorite) && words.every((word) => text.includes(word));
    })
    .sort((a, b) =>
      order === "name"
        ? a.name.localeCompare(b.name)
        : order === "created"
          ? b.createdAt.localeCompare(a.createdAt)
          : b.updatedAt.localeCompare(a.updatedAt),
    );
}
/** The algorithm, comparison or problem of a session, by id. */
export function subjectOf(session: Session): string {
  switch (session.kind) {
    case "playground":
      return session.algorithm;
    case "comparison":
      return session.group;
    case "counterexample":
      return session.problem;
    case "benchmark":
      return session.config.family;
    case "exercise":
      return session.exercise.title;
  }
}

export const exportWorkspaces = (items: readonly SavedWorkspace[]): string =>
  JSON.stringify({ format: "algoscope-workspaces", version: 1, workspaces: items }, null, 2);

/** Imported workspaces get new ids, so they never replace existing ones. */
export function importWorkspaces(text: string): SavedWorkspace[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new SessionError("This file is not valid JSON.");
  }
  const file = z
    .object({
      format: z.literal("algoscope-workspaces"),
      version: z.literal(1),
      workspaces: z.array(z.unknown()).max(WORKSPACE_LIMITS.file),
    })
    .safeParse(data);
  if (!file.success) throw new SessionError("This file is not an AlgoScope workspace export.");
  return file.data.workspaces.map((value, i) => {
    const parsed = workspaceSchema.safeParse(value);
    if (!parsed.success) throw new SessionError(`Workspace ${i + 1} in this file is damaged.`);
    return { ...parsed.data, id: crypto.randomUUID() };
  });
}

const recoverySchema = z.object({
  id: z.literal("last"),
  at: z.iso.datetime(),
  session: sessionSchema,
});
export type Recovery = z.infer<typeof recoverySchema>;
export const saveRecovery = (session: Session) =>
  database.write("recovery", { id: "last", at: new Date().toISOString(), session });
export async function readRecovery(): Promise<Recovery | null> {
  const parsed = recoverySchema.safeParse(await database.readOne("recovery", "last"));
  return parsed.success ? parsed.data : null;
}
export const clearRecovery = () => database.remove("recovery", "last");
