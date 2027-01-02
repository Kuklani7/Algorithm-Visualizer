/**
 * Small promise interface over IndexedDB. Everything stays in this browser. Where IndexedDB
 * is missing or blocked, data is kept in memory for the visit and `isPersistent` says so.
 */
const NAME = "algoscope";
/** 1: experiments, progress. 3: workspaces, notes, exercises, recovery, sync. */
const VERSION = 3;
export const STORES = [
  "experiments",
  "progress",
  "workspaces",
  "notes",
  "exercises",
  /** The last session, so that it survives a closed tab. */
  "recovery",
  /** What the account had at the last synchronization. Only used by the optional sync. */
  "sync",
] as const;
export type StoreName = (typeof STORES)[number];

export interface Stored {
  readonly id: string;
}

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

function readable(error: unknown): StorageError {
  const name = error instanceof DOMException ? error.name : "";
  return new StorageError(
    name === "QuotaExceededError"
      ? "The browser has no space left for this site. Delete saved data on the settings page and try again."
      : "The browser could not read or write its local storage.",
  );
}

const memory = new Map<StoreName, Map<string, Stored>>(STORES.map((s) => [s, new Map()]));
let opening: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(NAME, VERSION);
    } catch {
      resolve(null);
      return;
    }
    // Later versions add stores here. Existing ones are never dropped.
    request.onupgradeneeded = () => {
      for (const store of STORES)
        if (!request.result.objectStoreNames.contains(store))
          request.result.createObjectStore(store, { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      // Another tab wants to upgrade: let go and reopen at the next use.
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return opening;
}

export async function isPersistent(): Promise<boolean> {
  return (await open()) !== null;
}

async function request<T>(
  store: StoreName,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => { readonly result: T },
  fallback: (store: Map<string, Stored>) => T,
): Promise<T> {
  const db = await open();
  if (!db) return fallback(memory.get(store) ?? new Map());
  return new Promise<T>((resolve, reject) => {
    try {
      const transaction = db.transaction(store, mode);
      const pending = action(transaction.objectStore(store));
      // Only a finished transaction has really been written.
      transaction.oncomplete = () => resolve(pending.result);
      transaction.onabort = () => reject(readable(transaction.error));
      transaction.onerror = () => reject(readable(transaction.error));
    } catch (error) {
      reject(readable(error));
    }
  });
}

/** Values come back as `unknown`, because older or edited data has to be checked. */
export const readAll = (store: StoreName): Promise<unknown[]> =>
  request<unknown[]>(
    store,
    "readonly",
    (s) => s.getAll(),
    (m) => [...m.values()],
  );
export const readOne = (store: StoreName, id: string): Promise<unknown> =>
  request<unknown>(
    store,
    "readonly",
    (s) => s.get(id),
    (m) => m.get(id),
  );
export async function write<T extends Stored>(store: StoreName, value: T): Promise<void> {
  await request<unknown>(
    store,
    "readwrite",
    (s) => s.put(value),
    (m) => m.set(value.id, value),
  );
}
export async function remove(store: StoreName, id: string): Promise<void> {
  await request<unknown>(
    store,
    "readwrite",
    (s) => s.delete(id),
    (m) => m.delete(id),
  );
}
export async function clear(store: StoreName): Promise<void> {
  await request<unknown>(
    store,
    "readwrite",
    (s) => s.clear(),
    (m) => m.clear(),
  );
}
