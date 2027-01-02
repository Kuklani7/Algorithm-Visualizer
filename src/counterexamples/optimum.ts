/** Exact optima of partly finished solutions. They locate the first mistake of a strategy. */
import { nextUse } from "@/algorithms/greedy/offline-caching";
import type { Interval } from "@/algorithms/shared/intervals";

/** Fewest coins for every amount up to the given one. */
export function fewestCoins(coins: readonly number[], amount: number): number[] {
  const best = [0];
  for (let a = 1; a <= amount; a++)
    best[a] =
      1 + Math.min(Infinity, ...coins.map((c) => (c <= a ? (best[a - c] ?? Infinity) : Infinity)));
  return best;
}

export function bestKnapsack(
  items: readonly { readonly weight: number; readonly value: number }[],
  capacity: number,
): number {
  const best = Array.from({ length: capacity + 1 }, () => 0);
  for (const { weight, value } of items)
    for (let c = capacity; c >= weight; c--)
      best[c] = Math.max(best[c] ?? 0, (best[c - weight] ?? 0) + value);
  return best[capacity] ?? 0;
}

/** Largest total weight of compatible intervals. With weights of 1, their largest number. */
export function bestSchedule(intervals: readonly Interval[]): number {
  const sorted = [...intervals].sort((a, b) => a.end - b.end);
  const best = [0];
  sorted.forEach((interval, j) => {
    let before = j;
    while (before > 0 && (sorted[before - 1]?.end ?? 0) > interval.start) before--;
    best[j + 1] = Math.max(best[j] ?? 0, (best[before] ?? 0) + interval.weight);
  });
  return best[sorted.length] ?? 0;
}

/** Fewest misses from request `from` on, with these items already in the cache. */
export function fewestMisses(
  list: readonly string[],
  from: number,
  cached: readonly string[],
  capacity: number,
): number {
  const cache = new Set(cached);
  let misses = 0;
  for (let now = from; now < list.length; now++) {
    const item = list[now] ?? "";
    if (cache.has(item)) continue;
    misses++;
    if (cache.size >= capacity) {
      const victim = [...cache].reduce((a, b) =>
        nextUse(list, b, now) > nextUse(list, a, now) ? b : a,
      );
      cache.delete(victim);
    }
    cache.add(item);
  }
  return misses;
}
