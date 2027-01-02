/** Number of cache misses when the page that is needed farthest in the future is evicted. */
export function farthestInFuture(requests: string, capacity: number): number {
  const cache = new Set<string>();
  let misses = 0;
  [...requests].forEach((page, i) => {
    if (cache.has(page)) return;
    misses++;
    if (cache.size === capacity) {
      const nextUse = (p: string) => {
        const at = requests.indexOf(p, i + 1);
        return at === -1 ? Infinity : at;
      };
      const evicted = [...cache].reduce((a, b) => (nextUse(b) > nextUse(a) ? b : a));
      cache.delete(evicted);
    }
    cache.add(page);
  });
  return misses;
}
