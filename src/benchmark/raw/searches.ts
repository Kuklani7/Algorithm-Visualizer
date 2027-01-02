import type { Ops } from "../types";

export interface SearchData {
  readonly values: Int32Array;
  readonly target: number;
}

export function linear({ values, target }: SearchData, ops: Ops | null): number {
  for (let i = 0; i < values.length; i++) {
    if (ops) ops.comparisons++;
    if (values[i]! === target) return i;
  }
  return -1;
}

export function binary({ values, target }: SearchData, ops: Ops | null): number {
  let left = 0;
  let right = values.length - 1;
  while (left <= right) {
    const mid = (left + right) >> 1;
    const value = values[mid]!;
    if (ops) ops.comparisons++;
    if (value === target) return mid;
    if (value < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}

export function jump({ values, target }: SearchData, ops: Ops | null): number {
  const n = values.length;
  const size = Math.max(1, Math.floor(Math.sqrt(n)));
  let start = 0;
  while (start < n) {
    if (ops) ops.comparisons++;
    if (values[Math.min(start + size, n) - 1]! >= target) break;
    start += size;
  }
  const end = Math.min(start + size, n);
  for (let i = start; i < end; i++) {
    if (ops) ops.comparisons++;
    if (values[i]! === target) return i;
    if (values[i]! > target) break;
  }
  return -1;
}

export function bound(isLower: boolean) {
  return ({ values, target }: SearchData, ops: Ops | null): number => {
    let left = 0;
    let right = values.length;
    while (left < right) {
      const mid = (left + right) >> 1;
      const value = values[mid]!;
      if (ops) ops.comparisons++;
      if (isLower ? value < target : value <= target) left = mid + 1;
      else right = mid;
    }
    return left;
  };
}
