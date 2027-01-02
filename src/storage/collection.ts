/** A list of records in IndexedDB that several components show and change. */
import { create } from "zustand";
import type { z } from "zod";
import * as database from "./database";
import type { StoreName, Stored } from "./database";

interface CollectionState<T> {
  readonly status: "idle" | "loading" | "ready";
  readonly items: readonly T[];
  /** Records that no longer have a valid form. They are kept, but not shown. */
  readonly unreadable: readonly string[];
  readonly isPersistent: boolean;
  readonly problem: string | null;
}
export interface SavedRecord extends Stored {
  readonly createdAt: string;
  readonly updatedAt: string;
}

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "The change could not be saved.";

export function createCollection<T extends SavedRecord>(store: StoreName, schema: z.ZodType<T>) {
  const useStore = create<CollectionState<T>>()(() => ({
    status: "idle",
    items: [],
    unreadable: [],
    isPersistent: true,
    problem: null,
  }));
  const { getState: get, setState: set } = useStore;

  async function load(): Promise<void> {
    if (get().status === "idle") set({ status: "loading" });
    try {
      const items: T[] = [];
      const unreadable: string[] = [];
      for (const value of await database.readAll(store)) {
        const parsed = schema.safeParse(value);
        if (parsed.success) items.push(parsed.data);
        else unreadable.push(String((value as Partial<Stored> | null)?.id ?? ""));
      }
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      set({
        status: "ready",
        items,
        unreadable: unreadable.filter(Boolean),
        isPersistent: await database.isPersistent(),
        problem: null,
      });
    } catch (error) {
      set({ status: "ready", problem: messageOf(error) });
    }
  }
  /** Returns whether the change has been written. */
  async function change(action: () => Promise<void>, next: (items: readonly T[]) => T[]) {
    try {
      await action();
      set((s) => ({ items: next(s.items), problem: null }));
      return true;
    } catch (error) {
      set({ problem: messageOf(error) });
      return false;
    }
  }
  const put = (item: T) =>
    change(
      () => database.write(store, item),
      (items) => [item, ...items.filter((x) => x.id !== item.id)],
    );
  const remove = (id: string) =>
    change(
      () => database.remove(store, id),
      (items) => items.filter((x) => x.id !== id),
    );
  return { useStore, load, put, remove, get };
}

export const newRecord = (): SavedRecord => {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now };
};
