/**
 * Sorting without visualization. The tests check that every function here sorts and counts
 * exactly like its visualized version. Indexes are in range by construction, and `!` leaves
 * no trace in the compiled code.
 */
import { createRandom } from "@/utils/random";
import type { Ops } from "../types";

export type Numbers = Int32Array;

function swap(a: Numbers, i: number, j: number, ops: Ops | null): void {
  const x = a[i]!;
  a[i] = a[j]!;
  a[j] = x;
  if (ops) ops.swaps++;
}

export function bubble(a: Numbers, ops: Ops | null): Numbers {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let j = 0; j < end; j++) {
      if (ops) ops.comparisons++;
      if (a[j + 1]! < a[j]!) {
        swap(a, j, j + 1, ops);
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return a;
}

export function selection(a: Numbers, ops: Ops | null): Numbers {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      if (ops) ops.comparisons++;
      if (a[j]! < a[min]!) min = j;
    }
    if (min !== i) swap(a, i, min, ops);
  }
  return a;
}

export function insertion(a: Numbers, ops: Ops | null): Numbers {
  for (let i = 1; i < a.length; i++) {
    const key = a[i]!;
    let j = i - 1;
    while (j >= 0) {
      if (ops) ops.comparisons++;
      if (a[j]! <= key) break;
      a[j + 1] = a[j]!;
      if (ops) ops.writes++;
      j--;
    }
    if (j + 1 !== i) {
      a[j + 1] = key;
      if (ops) ops.writes++;
    }
  }
  return a;
}

export function merge(a: Numbers, ops: Ops | null): Numbers {
  const buffer = new Int32Array(a.length);
  if (ops) ops.memory = a.length;
  const sort = (lo: number, hi: number, depth: number) => {
    if (ops) ops.depth = Math.max(ops.depth, depth);
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid, depth + 1);
    sort(mid + 1, hi, depth + 1);
    for (let i = lo; i <= hi; i++) buffer[i] = a[i]!;
    let left = lo;
    let right = mid + 1;
    for (let k = lo; k <= hi; k++) {
      let takeRight = left > mid;
      if (left <= mid && right <= hi) {
        if (ops) ops.comparisons++;
        takeRight = buffer[right]! < buffer[left]!;
      }
      a[k] = takeRight ? buffer[right++]! : buffer[left++]!;
      if (ops) ops.writes++;
    }
  };
  if (a.length > 0) sort(0, a.length - 1, 1);
  return a;
}

export type Pivot = "first" | "last" | "median" | "random";
export const RANDOM_PIVOT_SEED = 1;

/**
 * Recurses into the smaller side and loops over the larger one. The comparisons and the
 * depth of the recursion tree stay the same, but bad pivots cannot overflow the stack.
 */
export function quick(pivot: Pivot) {
  return (a: Numbers, ops: Ops | null): Numbers => {
    const random = createRandom(RANDOM_PIVOT_SEED);
    const choose = (lo: number, hi: number): number => {
      if (pivot === "first") return lo;
      if (pivot === "last") return hi;
      if (pivot === "random") return lo + Math.floor(random() * (hi - lo + 1));
      const mid = (lo + hi) >> 1;
      const [x, y, z] = [a[lo]!, a[mid]!, a[hi]!];
      // The same index a stable sort of the three would put in the middle.
      if (x <= y) return y <= z ? mid : x <= z ? hi : lo;
      return x <= z ? lo : y <= z ? hi : mid;
    };
    const sort = (from: number, to: number, level: number) => {
      let lo = from;
      let hi = to;
      let depth = level;
      while (lo <= hi) {
        if (ops) ops.depth = Math.max(ops.depth, depth);
        if (lo === hi) return;
        const chosen = choose(lo, hi);
        const value = a[chosen]!;
        if (chosen !== hi) swap(a, chosen, hi, ops);
        let i = lo;
        for (let j = lo; j < hi; j++) {
          if (ops) ops.comparisons++;
          if (a[j]! < value) {
            if (i !== j) swap(a, i, j, ops);
            i++;
          }
        }
        if (i !== hi) swap(a, i, hi, ops);
        depth++;
        if (i - lo < hi - i) {
          sort(lo, i - 1, depth);
          lo = i + 1;
        } else {
          sort(i + 1, hi, depth);
          hi = i - 1;
        }
      }
    };
    sort(0, a.length - 1, 1);
    return a;
  };
}

export function heap(a: Numbers, ops: Ops | null): Numbers {
  const n = a.length;
  let size = n;
  const siftDown = (start: number) => {
    let i = start;
    for (;;) {
      const left = 2 * i + 1;
      if (left >= size) return;
      let c = left;
      if (left + 1 < size) {
        if (ops) ops.comparisons++;
        if (a[left]! < a[left + 1]!) c = left + 1;
      }
      if (ops) ops.comparisons++;
      if (a[i]! >= a[c]!) return;
      swap(a, i, c, ops);
      i = c;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(i);
  for (let end = n - 1; end > 0; end--) {
    swap(a, 0, end, ops);
    size = end;
    siftDown(0);
  }
  return a;
}

export function counting(a: Numbers, ops: Ops | null): Numbers {
  const n = a.length;
  if (n === 0) return a;
  let min = a[0]!;
  let max = a[0]!;
  for (let i = 1; i < n; i++) {
    if (a[i]! < min) min = a[i]!;
    if (a[i]! > max) max = a[i]!;
  }
  const counts = new Int32Array(max - min + 1);
  const output = new Int32Array(n);
  for (let i = 0; i < n; i++) counts[a[i]! - min]!++;
  for (let v = 1; v < counts.length; v++) counts[v]! += counts[v - 1]!;
  for (let j = n - 1; j >= 0; j--) output[--counts[a[j]! - min]!] = a[j]!;
  a.set(output);
  if (ops) {
    ops.writes += 2 * n;
    ops.memory = counts.length + n;
  }
  return a;
}

/** Base 10, like the visualized version, with counts instead of growing buckets. */
export function radix(a: Numbers, ops: Ops | null): Numbers {
  const n = a.length;
  let max = 0;
  for (let i = 0; i < n; i++) if (a[i]! > max) max = a[i]!;
  const output = new Int32Array(n);
  const starts = new Int32Array(11);
  for (let place = 1; max >= place && n > 0; place *= 10) {
    starts.fill(0);
    for (let i = 0; i < n; i++) starts[(Math.floor(a[i]! / place) % 10) + 1]!++;
    for (let d = 1; d < 11; d++) starts[d]! += starts[d - 1]!;
    for (let i = 0; i < n; i++) output[starts[Math.floor(a[i]! / place) % 10]!++] = a[i]!;
    a.set(output);
    if (ops) ops.writes += n;
  }
  if (ops) ops.memory = n + 10;
  return a;
}
