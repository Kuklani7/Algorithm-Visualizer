import { createRandom, randomInt } from "./random";

export const ARRAY_SHAPES = [
  { value: "random", label: "Random" },
  { value: "sorted", label: "Already sorted" },
  { value: "reversed", label: "Reverse sorted" },
  { value: "nearly", label: "Nearly sorted" },
  { value: "duplicates", label: "Many duplicates" },
] as const;
export type ArrayShape = (typeof ARRAY_SHAPES)[number]["value"];

export interface ArrayOptions {
  readonly shape: ArrayShape;
  readonly size: number;
  readonly min: number;
  readonly max: number;
  readonly seed: number;
}

export function generateArray({ shape, size, min, max, seed }: ArrayOptions): number[] {
  const random = createRandom(seed);
  const pool = Array.from({ length: Math.max(2, Math.ceil(size / 4)) }, () =>
    randomInt(random, min, max),
  );
  const values = Array.from({ length: size }, () =>
    shape === "duplicates"
      ? (pool[randomInt(random, 0, pool.length - 1)] ?? min)
      : randomInt(random, min, max),
  );
  if (shape === "random" || shape === "duplicates") return values;
  values.sort((a, b) => (shape === "reversed" ? b - a : a - b));
  if (shape === "nearly") {
    for (let n = 0; n < Math.max(1, size / 8); n++) {
      const i = randomInt(random, 0, size - 2);
      const a = values[i];
      const b = values[i + 1];
      if (a !== undefined && b !== undefined) [values[i], values[i + 1]] = [b, a];
    }
  }
  return values;
}
