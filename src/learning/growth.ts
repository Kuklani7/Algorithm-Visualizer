/** Functions for the growth demonstration, with a limit where numbers stop being useful. */
export const GROWTH = [
  { id: "1", label: "1", name: "Constant", f: () => 1 },
  { id: "log", label: "log₂ n", name: "Logarithmic", f: (n: number) => Math.log2(n) },
  { id: "n", label: "n", name: "Linear", f: (n: number) => n },
  { id: "nlogn", label: "n log₂ n", name: "Linearithmic", f: (n: number) => n * Math.log2(n) },
  { id: "n2", label: "n²", name: "Quadratic", f: (n: number) => n ** 2 },
  { id: "n3", label: "n³", name: "Cubic", f: (n: number) => n ** 3 },
  { id: "2n", label: "2ⁿ", name: "Exponential", f: (n: number) => 2 ** n },
  { id: "factorial", label: "n!", name: "Factorial", f: factorial },
] as const;
export type GrowthId = (typeof GROWTH)[number]["id"];

/** Values above this are not drawn. They are far beyond anything a computer could do. */
export const MAX_VALUE = 1e15;
export const MAX_N = 1000;

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n && result <= MAX_VALUE; i++) result *= i;
  return result;
}

/** Whole numbers from 1 to `max`, at most about `count` of them. */
export function sizesUpTo(max: number, count = 40): number[] {
  const step = Math.max(1, Math.round(max / count));
  const sizes = [1];
  for (let n = step === 1 ? 2 : step; n < max; n += step) sizes.push(n);
  return max > 1 ? [...sizes, max] : sizes;
}
export const growthPoints = (id: GrowthId, max: number) => {
  const curve = GROWTH.find((g) => g.id === id);
  return sizesUpTo(max)
    .map((n) => ({ x: n, y: curve?.f(n) ?? 0 }))
    .filter((p) => p.y <= MAX_VALUE);
};

const SPEED = 1e9;
const UNITS = [
  [60 * 60 * 24 * 365, "year"],
  [60 * 60 * 24, "day"],
  [60 * 60, "hour"],
  [60, "minute"],
  [1, "second"],
  [1e-3, "millisecond"],
  [1e-6, "microsecond"],
  [1e-9, "nanosecond"],
] as const;
/** How long that many operations take if a billion of them run in a second. */
export function durationOf(operations: number): string {
  if (operations > MAX_VALUE) return "more than 11 days";
  const seconds = operations / SPEED;
  const [size, name] = UNITS.find(([s]) => seconds >= s) ?? UNITS[UNITS.length - 1]!;
  const value = Math.round((seconds / size) * 10) / 10;
  return `${value.toLocaleString("en-US")} ${name}${value === 1 ? "" : "s"}`;
}
