/** Everything AlgoScope keeps in this browser, for the settings page. */
import * as database from "./database";

export interface StorageUse {
  readonly counts: Readonly<Record<database.StoreName, number>>;
  readonly isPersistent: boolean;
  /** Bytes of the whole site, as estimated by the browser. */
  readonly used: number | null;
  readonly quota: number | null;
}

export async function readStorageUse(): Promise<StorageUse> {
  const counts = Object.fromEntries(
    await Promise.all(
      database.STORES.map(async (s) => [s, (await database.readAll(s)).length] as const),
    ),
  ) as Record<database.StoreName, number>;
  const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
  return {
    counts,
    isPersistent: await database.isPersistent(),
    used: estimate?.usage ?? null,
    quota: estimate?.quota ?? null,
  };
}

/** Deletes saved data, progress, settings and lists of this site. Other sites are not touched. */
export async function clearLocalData(): Promise<void> {
  for (const store of database.STORES) await database.clear(store);
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith("algoscope")) localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so there is nothing to delete.
  }
}
