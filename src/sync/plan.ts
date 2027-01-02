/**
 * Decides what a synchronization has to do. It compares three states: this browser, the
 * account, and what both had at the last synchronization (the base). That way a change on
 * one side is told apart from a change on both, and a deletion from a record that is new.
 */
export const COLLECTIONS = ["workspaces", "notes", "exercises", "experiments", "progress"] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

export interface SyncRecord {
  readonly collection: CollectionName;
  readonly id: string;
  /** Changes whenever the content does. */
  readonly version: string;
  readonly data: unknown;
}
export type Base = ReadonlyMap<string, string>;
export interface Conflict {
  readonly key: string;
  /** Null when that side has deleted the record. */
  readonly local: SyncRecord | null;
  readonly remote: SyncRecord | null;
}
export interface SyncPlan {
  readonly upload: readonly SyncRecord[];
  readonly download: readonly SyncRecord[];
  readonly removeRemote: readonly SyncRecord[];
  readonly removeLocal: readonly SyncRecord[];
  readonly conflicts: readonly Conflict[];
  /** Equal on both sides, or gone from both. Only the base has to be updated. */
  readonly settled: readonly { readonly key: string; readonly version: string | null }[];
}

export const keyOf = ({ collection, id }: Pick<SyncRecord, "collection" | "id">) =>
  `${collection}:${id}`;

/** Experiments can be renamed and carry no date of change, so the name is part of it. */
export function versionOf(data: unknown): string {
  const d = data as Partial<Record<"updatedAt" | "at" | "createdAt" | "name", string>>;
  return d.updatedAt ?? d.at ?? `${d.createdAt ?? ""}|${d.name ?? ""}`;
}

export function planSync(
  local: readonly SyncRecord[],
  remote: readonly SyncRecord[],
  base: Base,
): SyncPlan {
  const plan = {
    upload: [] as SyncRecord[],
    download: [] as SyncRecord[],
    removeRemote: [] as SyncRecord[],
    removeLocal: [] as SyncRecord[],
    conflicts: [] as Conflict[],
    settled: [] as { key: string; version: string | null }[],
  };
  const here = new Map(local.map((r) => [keyOf(r), r]));
  const there = new Map(remote.map((r) => [keyOf(r), r]));
  for (const key of new Set([...here.keys(), ...there.keys(), ...base.keys()])) {
    const l = here.get(key) ?? null;
    const r = there.get(key) ?? null;
    const before = base.get(key);
    if (l?.version === r?.version) {
      if (before !== l?.version) plan.settled.push({ key, version: l?.version ?? null });
      continue;
    }
    const localChanged = l?.version !== before;
    const remoteChanged = r?.version !== before;
    if (localChanged && remoteChanged) {
      // Without a base, a record that only one side has is new there.
      if (before === undefined && !r && l) plan.upload.push(l);
      else if (before === undefined && !l && r) plan.download.push(r);
      else plan.conflicts.push({ key, local: l, remote: r });
    } else if (localChanged) {
      if (l) plan.upload.push(l);
      else if (r) plan.removeRemote.push(r);
    } else if (r) plan.download.push(r);
    else if (l) plan.removeLocal.push(l);
  }
  return plan;
}
