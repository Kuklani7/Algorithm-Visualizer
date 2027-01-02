/** neighbors[u] lists the right vertices for left vertex u. Returns [left, right] pairs. */
export function maximumMatching(neighbors: number[][]): [number, number][] {
  const partner = new Map<number, number>();
  const findPartner = (u: number, visited: Set<number>): boolean =>
    neighbors[u].some((v) => {
      if (visited.has(v)) return false;
      visited.add(v);
      // Take v if it is free, or if its current partner can move elsewhere.
      const current = partner.get(v);
      if (current !== undefined && !findPartner(current, visited)) return false;
      partner.set(v, u);
      return true;
    });
  neighbors.forEach((_, u) => findPartner(u, new Set()));
  return [...partner].map(([v, u]) => [u, v]);
}
