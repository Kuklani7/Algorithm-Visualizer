import type { Ops } from "../types";

export function fibonacciNaive(n: number, ops: Ops | null): number {
  const f = (k: number, depth: number): number => {
    if (ops) {
      ops.calls++;
      ops.depth = Math.max(ops.depth, depth);
    }
    return k < 2 ? k : f(k - 1, depth + 1) + f(k - 2, depth + 1);
  };
  return f(n, 1);
}

export function fibonacciMemo(n: number, ops: Ops | null): number {
  const cache = new Float64Array(n + 1).fill(-1);
  if (ops) ops.memory = n + 1;
  const f = (k: number, depth: number): number => {
    if (ops) {
      ops.calls++;
      ops.depth = Math.max(ops.depth, depth);
    }
    if (k < 2) return k;
    const known = cache[k]!;
    if (known !== -1) {
      if (ops) ops.hits++;
      return known;
    }
    const value = f(k - 1, depth + 1) + f(k - 2, depth + 1);
    cache[k] = value;
    if (ops) ops.cells++;
    return value;
  };
  return f(n, 1);
}

export function fibonacciTable(n: number, ops: Ops | null): number {
  const table = new Float64Array(Math.max(2, n + 1));
  table[1] = 1;
  for (let i = 2; i <= n; i++) {
    table[i] = table[i - 1]! + table[i - 2]!;
    if (ops) ops.cells++;
  }
  if (ops) ops.memory = n + 1;
  return table[n]!;
}

export function fibonacciRolling(n: number, ops: Ops | null): number {
  let before = 0;
  let current = 1;
  if (n === 0) return 0;
  for (let i = 2; i <= n; i++) {
    const next = before + current;
    before = current;
    current = next;
    if (ops) ops.cells++;
  }
  if (ops) ops.memory = 2;
  return current;
}

export interface TextPair {
  readonly a: string;
  readonly b: string;
}

/** Length of the longest common subsequence with the full table. */
export function lcsTable({ a, b }: TextPair, ops: Ops | null): number {
  const width = b.length + 1;
  const table = new Int32Array((a.length + 1) * width);
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const at = i * width + j;
      table[at] =
        a.charCodeAt(i - 1) === b.charCodeAt(j - 1)
          ? table[at - width - 1]! + 1
          : Math.max(table[at - width]!, table[at - 1]!);
      if (ops) ops.cells++;
    }
  if (ops) ops.memory = table.length;
  return table[table.length - 1]!;
}

/** The same numbers, keeping only one row and the diagonal value. */
export function lcsRow({ a, b }: TextPair, ops: Ops | null): number {
  const row = new Int32Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]!;
      row[j] =
        a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? diagonal + 1 : Math.max(above, row[j - 1]!);
      diagonal = above;
      if (ops) ops.cells++;
    }
  }
  if (ops) ops.memory = row.length;
  return row[b.length]!;
}

/** Top-down with a cache, which skips states that are never needed. */
export function lcsMemo({ a, b }: TextPair, ops: Ops | null): number {
  const width = b.length + 1;
  const cache = new Int32Array((a.length + 1) * width).fill(-1);
  if (ops) ops.memory = cache.length;
  const solve = (i: number, j: number, depth: number): number => {
    if (ops) {
      ops.calls++;
      ops.depth = Math.max(ops.depth, depth);
    }
    if (i === 0 || j === 0) return 0;
    const at = i * width + j;
    if (cache[at]! !== -1) {
      if (ops) ops.hits++;
      return cache[at]!;
    }
    const value =
      a.charCodeAt(i - 1) === b.charCodeAt(j - 1)
        ? solve(i - 1, j - 1, depth + 1) + 1
        : Math.max(solve(i - 1, j, depth + 1), solve(i, j - 1, depth + 1));
    cache[at] = value;
    if (ops) ops.cells++;
    return value;
  };
  return solve(a.length, b.length, 1);
}

export interface Items {
  readonly weight: Int32Array;
  readonly value: Int32Array;
  readonly capacity: number;
}

export function knapsackTable({ weight, value, capacity }: Items, ops: Ops | null): number {
  const width = capacity + 1;
  const table = new Int32Array((weight.length + 1) * width);
  for (let i = 1; i <= weight.length; i++) {
    const w = weight[i - 1]!;
    const v = value[i - 1]!;
    for (let c = 0; c <= capacity; c++) {
      const without = table[(i - 1) * width + c]!;
      table[i * width + c] =
        w <= c ? Math.max(without, table[(i - 1) * width + c - w]! + v) : without;
      if (ops) ops.cells++;
    }
  }
  if (ops) ops.memory = table.length;
  return table[table.length - 1]!;
}

/** One row, filled from right to left so that no item is used twice. */
export function knapsackRow({ weight, value, capacity }: Items, ops: Ops | null): number {
  const row = new Int32Array(capacity + 1);
  for (let i = 0; i < weight.length; i++) {
    const w = weight[i]!;
    const v = value[i]!;
    for (let c = capacity; c >= w; c--) {
      row[c] = Math.max(row[c]!, row[c - w]! + v);
      if (ops) ops.cells++;
    }
  }
  if (ops) ops.memory = row.length;
  return row[capacity]!;
}
