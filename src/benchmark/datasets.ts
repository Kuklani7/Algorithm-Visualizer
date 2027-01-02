/** Reproducible inputs. The same size, options and seed always give the same data. */
import type { MatchData } from "./raw/strings";
import { createRandom, randomInt, shuffle } from "@/utils/random";
import { buildRawGraph, type RawGraph, type RawGrid } from "./raw/graph";
import type { Items, TextPair } from "./raw/dynamic";
import type { SearchData } from "./raw/searches";
import type { UnionFindData } from "./raw/union-find";
import type { DatasetOptions } from "./types";

export const ARRAY_DISTRIBUTIONS = [
  { id: "uniform", label: "Random", help: "Whole numbers from 0 to 999,999." },
  { id: "sorted", label: "Already sorted", help: "Random values in ascending order." },
  { id: "reversed", label: "Reverse sorted", help: "Random values in descending order." },
  { id: "nearly", label: "Nearly sorted", help: "Sorted, then one swap per 20 values." },
  { id: "identical", label: "All equal", help: "One value, repeated." },
  { id: "duplicates", label: "Many duplicates", help: "About √n different values." },
  { id: "small-range", label: "Small range", help: "Whole numbers from 0 to 99." },
  {
    id: "large-range",
    label: "Large range",
    help: "Whole numbers from 0 to 999,999,999. Counting sort would need one counter for each.",
  },
  { id: "alternating", label: "Alternating", help: "Low and high values take turns." },
  {
    id: "median-worst",
    label: "Bad for median of three",
    help: "Built backwards so that the median of three is always the second smallest value. Quick sort with that rule then takes quadratic time.",
  },
] as const;

export function generateNumbers(size: number, { distribution, seed }: DatasetOptions): Int32Array {
  const random = createRandom(seed);
  const top =
    distribution === "small-range" ? 99 : distribution === "large-range" ? 999_999_999 : 999_999;
  const values = new Int32Array(size);
  if (distribution === "identical") return values.fill(randomInt(random, 0, top));
  const kinds = Math.max(2, Math.round(Math.sqrt(size)));
  for (let i = 0; i < size; i++)
    values[i] =
      distribution === "duplicates" ? randomInt(random, 1, kinds) : randomInt(random, 0, top);
  switch (distribution) {
    case "sorted":
      return values.sort();
    case "reversed":
      return values.sort().reverse();
    case "nearly": {
      values.sort();
      for (let k = 0; k < Math.ceil(size / 20); k++) {
        const i = randomInt(random, 0, size - 1);
        const j = randomInt(random, 0, size - 1);
        [values[i], values[j]] = [values[j] ?? 0, values[i] ?? 0];
      }
      return values;
    }
    case "alternating": {
      const sorted = values.slice().sort();
      for (let i = 0; i < size; i++)
        values[i] = sorted[i % 2 === 0 ? i / 2 : size - 1 - (i - 1) / 2] ?? 0;
      return values;
    }
    case "median-worst":
      return medianWorst(size);
    default:
      return values;
  }
}

/**
 * Undoes one partition after the other, starting from the sorted last few values. Before each
 * step back, the range from `lo + 2` holds the right side that the partition would leave. The
 * two smallest values are then placed so that one is first and the other is in the middle.
 */
function medianWorst(size: number): Int32Array {
  const a = Int32Array.from({ length: size }, (_, i) => i);
  const hi = size - 1;
  const base = size - (size % 2 === 0 ? 4 : 3);
  for (let lo = base - 2; lo >= 0; lo -= 2) {
    const mid = (lo + hi) >> 1;
    a[lo + 1] = a[hi] ?? 0;
    a[hi] = a[mid] ?? 0;
    a[mid] = lo + 1;
    a[lo] = lo;
  }
  return a;
}

export const SEARCH_DISTRIBUTIONS = [
  { id: "random", label: "Random position", help: "A random value of the array is the target." },
  { id: "first", label: "At the beginning", help: "The target is the first value." },
  { id: "middle", label: "In the middle", help: "The target is the middle value." },
  { id: "last", label: "At the end", help: "The target is the last value." },
  { id: "absent", label: "Not in the array", help: "The target lies between two values." },
  { id: "duplicates", label: "Duplicates", help: "Every value occurs about √n times." },
] as const;

/** A sorted array of even numbers, so that odd targets are never in it. */
export function generateSearch(size: number, { distribution, seed }: DatasetOptions): SearchData {
  const random = createRandom(seed);
  const run = distribution === "duplicates" ? Math.max(2, Math.round(Math.sqrt(size))) : 1;
  const values = new Int32Array(size);
  let value = 0;
  for (let i = 0; i < size; i++) {
    if (i % run === 0) value += 2 * randomInt(random, 1, 3);
    values[i] = value;
  }
  const at =
    distribution === "first"
      ? 0
      : distribution === "middle"
        ? size >> 1
        : distribution === "last"
          ? size - 1
          : randomInt(random, 0, size - 1);
  const target = (values[at] ?? 0) + (distribution === "absent" ? 1 : 0);
  return { values, target };
}

export const PATH_DISTRIBUTIONS = [
  { id: "weighted", label: "Random weights", help: "Connected, directed, weights from 1 to 100." },
  { id: "unit", label: "Unit weights", help: "Connected, directed, every weight is 1." },
  { id: "zero-one", label: "0-1 weights", help: "Connected, directed, weights 0 and 1." },
  {
    id: "negative",
    label: "Negative weights",
    help: "Connected and directed, with negative edges but no negative cycle.",
  },
  {
    id: "disconnected",
    label: "Disconnected",
    help: "Two halves without edges between them, weights from 1 to 100.",
  },
  { id: "dag", label: "DAG", help: "Every edge leads to a later vertex, weights from 1 to 100." },
] as const;
export const TREE_DISTRIBUTIONS = [
  { id: "weighted", label: "Connected", help: "Connected, undirected, weights from 1 to 100." },
  { id: "unit", label: "Equal weights", help: "Connected, undirected, every weight is 1." },
  {
    id: "disconnected",
    label: "Disconnected",
    help: "Two halves without edges between them. The result is a forest.",
  },
] as const;
export const TRAVERSAL_DISTRIBUTIONS = [
  { id: "weighted", label: "Connected", help: "A random undirected graph in one piece." },
  {
    id: "disconnected",
    label: "Disconnected",
    help: "Two halves without edges between them. Only one of them is reached.",
  },
] as const;
export const DIRECTED_DISTRIBUTIONS = [
  { id: "weighted", label: "Random directed", help: "Every vertex can be reached from the first." },
  { id: "dag", label: "DAG", help: "No cycles, so every vertex is its own component." },
] as const;

export function possibleEdges(n: number, directed: boolean, distribution = ""): number {
  const pairs = (k: number) => (k * (k - 1)) / 2;
  if (distribution === "disconnected")
    return (pairs(Math.ceil(n / 2)) + pairs(Math.floor(n / 2))) * (directed ? 2 : 1);
  return pairs(n) * (directed && distribution !== "dag" ? 2 : 1);
}

/** Number of edges for a density. Never below what keeps each part connected. */
export function edgeCount(
  n: number,
  density: number,
  directed: boolean,
  distribution: string,
): number {
  const most = possibleEdges(n, directed, distribution);
  const least = distribution === "disconnected" ? Math.max(0, n - 2) : n - 1;
  return Math.min(most, Math.max(least, Math.round(density * most)));
}

export function generateGraph(
  n: number,
  { distribution, density, seed }: DatasetOptions,
  directed: boolean,
): RawGraph {
  const random = createRandom(seed);
  const names = shuffle(
    Array.from({ length: n }, (_, v) => v),
    random,
  );
  const isSplit = distribution === "disconnected";
  const half = Math.ceil(n / 2);
  const wanted = edgeCount(n, density, directed, distribution);
  const edges: [number, number, number][] = [];
  const used = new Set<number>();
  // Random heights turn weights negative without ever creating a negative cycle.
  const height = Array.from({ length: n }, () =>
    distribution === "negative" ? randomInt(random, 0, 60) : 0,
  );
  const add = (i: number, j: number): boolean => {
    const key = directed ? i * n + j : Math.min(i, j) * n + Math.max(i, j);
    if (i === j || used.has(key)) return false;
    used.add(key);
    const base =
      distribution === "unit"
        ? 1
        : distribution === "zero-one"
          ? randomInt(random, 0, 1)
          : randomInt(random, 1, 100);
    edges.push([names[i] ?? 0, names[j] ?? 0, base + (height[i] ?? 0) - (height[j] ?? 0)]);
    return true;
  };
  for (let v = 1; v < n; v++) {
    const first = isSplit && v >= half ? half : 0;
    if (v !== first) add(randomInt(random, first, v - 1), v);
  }
  const most = possibleEdges(n, directed, distribution);
  const connects = (i: number, j: number) =>
    i !== j &&
    (!isSplit || i < half === j < half) &&
    (distribution !== "dag" || i < j) &&
    (directed || i < j);
  if (wanted > most * 0.4) {
    // Dense: guessing free pairs would take long, so list them all.
    const pairs: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (connects(i, j)) pairs.push([i, j]);
    for (const [i, j] of shuffle(pairs, random)) {
      if (edges.length >= wanted) break;
      add(i, j);
    }
  } else {
    while (edges.length < wanted) {
      const i = randomInt(random, 0, n - 1);
      const j = randomInt(random, 0, n - 1);
      if (connects(i, j)) add(i, j);
    }
  }
  return buildRawGraph(n, directed, edges, names[0] ?? 0, names[n - 1] ?? 0);
}

export const GRID_DISTRIBUTIONS = [
  { id: "open", label: "No walls", help: "An empty square grid, from corner to corner." },
  { id: "walls", label: "Random walls", help: "A quarter of the cells are walls." },
] as const;

/** A square grid with `side` rows. A free path always exists along the border. */
export function generateGrid(side: number, { distribution, seed }: DatasetOptions): RawGrid {
  const random = createRandom(seed);
  const walls = new Uint8Array(side * side);
  if (distribution === "walls")
    for (let r = 1; r < side - 1; r++)
      for (let c = 1; c < side - 1; c++) walls[r * side + c] = random() < 0.25 ? 1 : 0;
  return { rows: side, columns: side, walls, start: 0, goal: side * side - 1 };
}

export const TEXT_DISTRIBUTIONS = [
  { id: "random", label: "Random letters", help: "Two texts over four letters." },
  { id: "similar", label: "Similar texts", help: "The second text changes a tenth of the first." },
  { id: "different", label: "Nothing in common", help: "The texts share no letter." },
] as const;

export function generateTexts(size: number, { distribution, seed }: DatasetOptions): TextPair {
  const random = createRandom(seed);
  const text = (letters: string) =>
    Array.from({ length: size }, () => letters[randomInt(random, 0, letters.length - 1)]).join("");
  const a = text("ACGT");
  if (distribution === "different") return { a, b: text("wxyz") };
  if (distribution === "similar")
    return {
      a,
      b: [...a].map((c) => (random() < 0.1 ? "ACGT"[randomInt(random, 0, 3)] : c)).join(""),
    };
  return { a, b: text("ACGT") };
}

export const ITEM_DISTRIBUTIONS = [
  { id: "random", label: "Random items", help: "Weights from 1 to 50 and values from 1 to 100." },
  { id: "heavy", label: "Heavy items", help: "Weights from 25 to 50, so fewer items fit." },
] as const;
/** The capacity grows with the items, so the table has about 10 n² cells. */
export const KNAPSACK_CAPACITY_PER_ITEM = 10;

export function generateItems(size: number, { distribution, seed }: DatasetOptions): Items {
  const random = createRandom(seed);
  const lightest = distribution === "heavy" ? 25 : 1;
  return {
    weight: Int32Array.from({ length: size }, () => randomInt(random, lightest, 50)),
    value: Int32Array.from({ length: size }, () => randomInt(random, 1, 100)),
    capacity: size * KNAPSACK_CAPACITY_PER_ITEM,
  };
}

export const UNION_DISTRIBUTIONS = [
  { id: "random", label: "Random unions", help: "n random unions, then n random finds." },
  {
    id: "chain",
    label: "Chain",
    help: "Unions in an order that builds one long path without union by rank.",
  },
] as const;

export function generateUnions(n: number, { distribution, seed }: DatasetOptions): UnionFindData {
  const random = createRandom(seed);
  const pick = () => randomInt(random, 0, n - 1);
  const finds = Int32Array.from({ length: n }, pick);
  if (distribution === "chain")
    return {
      n,
      a: Int32Array.from({ length: n - 1 }, (_, k) => k),
      b: Int32Array.from({ length: n - 1 }, (_, k) => k + 1),
      finds,
    };
  return {
    n,
    a: Int32Array.from({ length: n }, pick),
    b: Int32Array.from({ length: n }, pick),
    finds,
  };
}

export const MATCH_DISTRIBUTIONS = [
  { id: "random", label: "Random letters", help: "Most mismatches come at the first character." },
  {
    id: "periodic",
    label: "Repeated letter",
    help: "Almost every character matches, which is the worst case of naive matching.",
  },
] as const;

/** The pattern grows with the text, up to 200 characters. */
export const patternLength = (size: number) => Math.max(2, Math.min(200, Math.floor(size / 10)));

export function generateMatch(size: number, { distribution, seed }: DatasetOptions): MatchData {
  const m = patternLength(size);
  if (distribution === "periodic")
    return { text: "A".repeat(size - 1) + "B", pattern: "A".repeat(m - 1) + "B" };
  const random = createRandom(seed);
  const text = Array.from({ length: size }, () => "ACGT"[randomInt(random, 0, 3)]).join("");
  const at = randomInt(random, 0, size - m);
  return { text, pattern: text.slice(at, at + m) };
}
