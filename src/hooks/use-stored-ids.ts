import { useSyncExternalStore } from "react";
import { isAlgorithmId } from "@/algorithms/catalog";
import type { AlgorithmId } from "@/types/algorithm";

const NONE: readonly AlgorithmId[] = [];

/** A list of algorithm ids in localStorage, shared by every component that uses it. */
function createStoredIds(key: string, limit: number) {
  const listeners = new Set<() => void>();
  let raw: string | null = null;
  let ids = NONE;

  const read = (): readonly AlgorithmId[] => {
    let stored: string | null;
    try {
      stored = localStorage.getItem(key);
    } catch {
      return ids; // Storage can be blocked; the list then lasts for this visit.
    }
    if (stored === raw) return ids;
    raw = stored;
    try {
      const parsed: unknown = JSON.parse(stored ?? "[]");
      ids = Array.isArray(parsed) ? parsed.filter(isAlgorithmId) : NONE;
    } catch {
      ids = NONE;
    }
    return ids;
  };
  const write = (next: readonly AlgorithmId[]) => {
    ids = next.slice(0, limit);
    raw = JSON.stringify(ids);
    try {
      localStorage.setItem(key, raw);
    } catch {
      // See above.
    }
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  };
  return { read, write, useIds: () => useSyncExternalStore(subscribe, read, () => NONE) };
}

const favorites = createStoredIds("algoscope-favorites", 100);
const recents = createStoredIds("algoscope-recent", 6);

export const useFavorites = favorites.useIds;
export const useRecents = recents.useIds;

export function toggleFavorite(id: AlgorithmId): void {
  const ids = favorites.read();
  favorites.write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
}
export function recordVisit(id: AlgorithmId): void {
  const ids = recents.read();
  if (ids[0] !== id) recents.write([id, ...ids.filter((x) => x !== id)]);
}
