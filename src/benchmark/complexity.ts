/** Theoretical curves and what the measurements suggest. Suggestions, never proofs. */
export const CURVES = [
  { id: "1", label: "1", f: () => 1 },
  { id: "log", label: "log n", f: (n: number) => Math.log2(Math.max(2, n)) },
  { id: "n", label: "n", f: (n: number) => n },
  { id: "nlogn", label: "n log n", f: (n: number) => n * Math.log2(Math.max(2, n)) },
  { id: "n2", label: "n²", f: (n: number) => n ** 2 },
  { id: "n3", label: "n³", f: (n: number) => n ** 3 },
  { id: "2n", label: "2ⁿ", f: (n: number) => 2 ** n },
] as const;
export type CurveId = (typeof CURVES)[number]["id"];

export interface XY {
  readonly x: number;
  readonly y: number;
}

/**
 * Scales a curve so that it meets the measurement at the largest size. That point has the
 * smallest share of constant overhead. The scale carries no meaning beyond the drawing.
 */
export function normalize(points: readonly XY[], f: (x: number) => number): XY[] {
  const last = points.at(-1);
  if (!last) return [];
  const scale = last.y / f(last.x);
  return Number.isFinite(scale) ? points.map(({ x }) => ({ x, y: scale * f(x) })) : [];
}

export interface Doubling {
  readonly from: number;
  readonly to: number;
  readonly ratio: number;
  /** log₂ of the ratio, scaled to an exact doubling. About 1 for linear, 2 for quadratic. */
  readonly exponent: number;
}

/** Compares measurements whose sizes differ by a factor of about two. */
export function doublings(points: readonly XY[]): Doubling[] {
  return points.flatMap((a) => {
    const b = points
      .filter((p) => p.x / a.x >= 1.8 && p.x / a.x <= 2.2)
      .sort((p, q) => Math.abs(p.x / a.x - 2) - Math.abs(q.x / a.x - 2))[0];
    if (!b || a.y <= 0 || b.y <= 0) return [];
    const ratio = b.y / a.y;
    return [{ from: a.x, to: b.x, ratio, exponent: Math.log(ratio) / Math.log(b.x / a.x) }];
  });
}

/** Slope of a straight line through the points on two logarithmic axes. */
export function growthExponent(points: readonly XY[]): number | null {
  const logs = points
    .filter((p) => p.x > 0 && p.y > 0)
    .map((p) => [Math.log(p.x), Math.log(p.y)] as const);
  if (logs.length < 3) return null;
  const mx = logs.reduce((s, [x]) => s + x, 0) / logs.length;
  const my = logs.reduce((s, [, y]) => s + y, 0) / logs.length;
  const spread = logs.reduce((s, [x]) => s + (x - mx) ** 2, 0);
  return spread === 0 ? null : logs.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / spread;
}

/** The curve whose shape is closest, by the spread of log(measured / curve). */
export function closestCurve(
  points: readonly XY[],
): { readonly id: CurveId; readonly label: string; readonly error: number } | null {
  const usable = points.filter((p) => p.y > 0);
  if (usable.length < 4) return null;
  const ranked = CURVES.flatMap(({ id, label, f }) => {
    const logs = usable.map((p) => Math.log(p.y) - Math.log(f(p.x)));
    const mean = logs.reduce((s, r) => s + r, 0) / logs.length;
    const error = Math.sqrt(logs.reduce((s, r) => s + (r - mean) ** 2, 0) / logs.length);
    return Number.isFinite(error) ? [{ id, label, error }] : [];
  }).sort((a, b) => a.error - b.error);
  return ranked[0] ?? null;
}
