/** Descriptive statistics. No sample is ever removed, including outliers. */
export interface Statistics {
  readonly count: number;
  readonly mean: number;
  readonly median: number;
  readonly min: number;
  readonly max: number;
  /** Sample variance, divided by count − 1. 0 for a single sample. */
  readonly variance: number;
  readonly deviation: number;
  readonly p25: number;
  readonly p75: number;
  readonly p95: number;
  readonly iqr: number;
}

/**
 * Linear interpolation between the closest ranks (type 7 of Hyndman and Fan, the default of
 * NumPy, R and spreadsheets): position (count − 1) · p in the sorted samples.
 */
export function percentile(sorted: readonly number[], p: number): number {
  const at = (sorted.length - 1) * p;
  const low = sorted[Math.floor(at)] ?? NaN;
  const high = sorted[Math.ceil(at)] ?? NaN;
  return low + (high - low) * (at - Math.floor(at));
}

export function summarize(samples: readonly number[]): Statistics | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const count = sorted.length;
  const mean = sorted.reduce((sum, x) => sum + x, 0) / count;
  const variance =
    count > 1 ? sorted.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (count - 1) : 0;
  const [p25, p75] = [percentile(sorted, 0.25), percentile(sorted, 0.75)];
  return {
    count,
    mean,
    median: percentile(sorted, 0.5),
    min: sorted[0] ?? NaN,
    max: sorted[count - 1] ?? NaN,
    variance,
    deviation: Math.sqrt(variance),
    p25,
    p75,
    p95: percentile(sorted, 0.95),
    iqr: p75 - p25,
  };
}

/** How many times faster than the baseline. Null when either time cannot be relied on. */
export function speedup(
  baseline: { readonly median: number; readonly isReliable: boolean } | null,
  other: { readonly median: number; readonly isReliable: boolean } | null,
): number | null {
  if (!baseline?.isReliable || !other?.isReliable || other.median <= 0 || baseline.median <= 0)
    return null;
  return baseline.median / other.median;
}
