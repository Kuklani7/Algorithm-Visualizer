import type { Ops } from "../types";

export interface MatchData {
  readonly text: string;
  readonly pattern: string;
}

export function naive({ text, pattern }: MatchData, ops: Ops | null): number[] {
  const found: number[] = [];
  for (let s = 0; s + pattern.length <= text.length; s++) {
    let j = 0;
    while (j < pattern.length) {
      if (ops) ops.comparisons++;
      if (text.charCodeAt(s + j) !== pattern.charCodeAt(j)) break;
      j++;
    }
    if (j === pattern.length) found.push(s);
  }
  return found;
}

export function kmp({ text, pattern }: MatchData, ops: Ops | null): number[] {
  const m = pattern.length;
  const pi = new Int32Array(m);
  if (ops) ops.memory = m;
  const extend = (k: number, code: number) => {
    for (;;) {
      if (ops) ops.comparisons++;
      if (pattern.charCodeAt(k) === code) return k + 1;
      if (k === 0) return 0;
      k = pi[k - 1]!;
    }
  };
  for (let i = 1, k = 0; i < m; i++) pi[i] = k = extend(k, pattern.charCodeAt(i));
  const found: number[] = [];
  for (let i = 0, j = 0; i < text.length; i++) {
    j = extend(j, text.charCodeAt(i));
    if (j < m) continue;
    found.push(i - m + 1);
    j = pi[m - 1]!;
  }
  return found;
}

export function zMatch({ text, pattern }: MatchData, ops: Ops | null): number[] {
  const m = pattern.length;
  const s = `${pattern}\u0000${text}`;
  const z = new Int32Array(s.length);
  if (ops) ops.memory = s.length;
  const found: number[] = [];
  for (let i = 1, left = 0, right = 0; i < s.length; i++) {
    let length = i < right ? Math.min(right - i, z[i - left]!) : 0;
    while (i + length < s.length) {
      if (ops) ops.comparisons++;
      if (s.charCodeAt(length) !== s.charCodeAt(i + length)) break;
      length++;
    }
    z[i] = length;
    if (i + length > right) [left, right] = [i, i + length];
    if (length === m) found.push(i - m - 1);
  }
  return found;
}
