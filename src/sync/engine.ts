import { z } from "zod";
import { parseExperiment } from "@/benchmark/experiment";
import { eventSchema } from "@/learning/progress";
import * as database from "@/storage/database";
import { savedExerciseSchema } from "@/storage/exercises";
import { noteSchema } from "@/storage/notes";
import { workspaceSchema } from "@/storage/workspaces";
import {
  COLLECTIONS,
  keyOf,
  planSync,
  versionOf,
  type CollectionName,
  type Conflict,
  type SyncRecord,
} from "./plan";

/** The account side. Supabase implements it, and tests use one in memory. */
export interface RemoteStore {
  list(): Promise<readonly SyncRecord[]>;
  upsert(records: readonly SyncRecord[]): Promise<void>;
  remove(records: readonly SyncRecord[]): Promise<void>;
}
export interface SyncResult {
  readonly uploaded: number;
  readonly downloaded: number;
  readonly deleted: number;
  /** Records of the account that this version cannot read. They are left alone. */
  readonly skipped: number;
  readonly conflicts: readonly Conflict[];
}
export type Resolution = "local" | "remote" | "both";

const baseSchema = z.object({ id: z.string(), version: z.string() });
/** What comes from the account is checked like any import before it is stored. */
const isValid: Readonly<Record<CollectionName, (data: unknown) => boolean>> = {
  workspaces: (d) => workspaceSchema.safeParse(d).success,
  notes: (d) => noteSchema.safeParse(d).success,
  exercises: (d) => savedExerciseSchema.safeParse(d).success,
  progress: (d) => eventSchema.safeParse(d).success,
  experiments: (d) => parseExperiment(d) !== null,
};

export async function readLocal(): Promise<SyncRecord[]> {
  const lists = await Promise.all(
    COLLECTIONS.map(async (collection) =>
      (await database.readAll(collection)).filter(isValid[collection]).map((data) => ({
        collection,
        id: (data as database.Stored).id,
        version: versionOf(data),
        data,
      })),
    ),
  );
  return lists.flat();
}
async function readBase(): Promise<Map<string, string>> {
  const entries = (await database.readAll("sync")).flatMap(
    (v) => baseSchema.safeParse(v).data ?? [],
  );
  return new Map(entries.map((e) => [e.id, e.version]));
}
const settle = (key: string, version: string | null) =>
  version === null ? database.remove("sync", key) : database.write("sync", { id: key, version });
const writeLocal = (r: SyncRecord) => database.write(r.collection, r.data as database.Stored);

/** Runs everything that is clear. Conflicts are returned and change nothing. */
export async function synchronize(remote: RemoteStore): Promise<SyncResult> {
  const all = await remote.list();
  const readable = all.filter(
    (r) => isValid[r.collection](r.data) && (r.data as database.Stored).id === r.id,
  );
  const unreadable = new Set(all.filter((r) => !readable.includes(r)).map(keyOf));
  const local = (await readLocal()).filter((r) => !unreadable.has(keyOf(r)));
  const base = await readBase();
  for (const key of unreadable) base.delete(key);
  const plan = planSync(local, readable, base);

  await remote.upsert(plan.upload);
  for (const r of plan.upload) await settle(keyOf(r), r.version);
  await remote.remove(plan.removeRemote);
  for (const r of plan.removeRemote) await settle(keyOf(r), null);
  for (const r of plan.download) {
    await writeLocal(r);
    await settle(keyOf(r), r.version);
  }
  for (const r of plan.removeLocal) {
    await database.remove(r.collection, r.id);
    await settle(keyOf(r), null);
  }
  for (const { key, version } of plan.settled) await settle(key, version);
  return {
    uploaded: plan.upload.length,
    downloaded: plan.download.length,
    deleted: plan.removeRemote.length + plan.removeLocal.length,
    skipped: unreadable.size,
    conflicts: plan.conflicts,
  };
}

/** Applies the decision of the user about one conflict. */
export async function resolveConflict(
  remote: RemoteStore,
  { key, local, remote: theirs }: Conflict,
  choice: Resolution,
): Promise<void> {
  if (choice === "both" && local && theirs) {
    const id = crypto.randomUUID();
    await writeLocal({ ...local, data: { ...(local.data as database.Stored), id } });
  }
  if (choice === "local") {
    if (local) await remote.upsert([local]);
    else if (theirs) await remote.remove([theirs]);
    await settle(key, local?.version ?? null);
  } else {
    if (theirs) await writeLocal(theirs);
    else if (local) await database.remove(local.collection, local.id);
    await settle(key, theirs?.version ?? null);
  }
}

/** After signing out of one account, another one must not inherit its history. */
export const forgetBase = () => database.clear("sync");
