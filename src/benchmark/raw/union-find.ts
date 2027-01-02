import type { Ops } from "../types";

/** Pairs to unite, followed by elements to look up. */
export interface UnionFindData {
  readonly n: number;
  readonly a: Int32Array;
  readonly b: Int32Array;
  readonly finds: Int32Array;
}

export function disjointSets(useRank: boolean, compress: boolean) {
  return ({ n, a, b, finds }: UnionFindData, ops: Ops | null) => {
    const parent = Int32Array.from({ length: n }, (_, x) => x);
    const rank = new Uint8Array(n);
    let sets = n;
    const find = (x: number) => {
      let root = x;
      while (parent[root]! !== root) {
        root = parent[root]!;
        if (ops) ops.links++;
      }
      if (compress)
        for (let v = x; parent[v]! !== root;) {
          const up = parent[v]!;
          parent[v] = root;
          if (ops) ops.writes++;
          v = up;
        }
      return root;
    };
    for (let k = 0; k < a.length; k++) {
      let x = find(a[k]!);
      let y = find(b[k]!);
      if (x === y) continue;
      if (useRank) {
        if (rank[x]! < rank[y]!) [x, y] = [y, x];
        if (rank[x] === rank[y]) rank[x]!++;
        parent[y] = x;
      } else parent[x] = y;
      sets--;
      if (ops) ops.writes++;
    }
    for (let k = 0; k < finds.length; k++) find(finds[k]!);
    return { sets, parent };
  };
}
