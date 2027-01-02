/** Small random inputs for practice. The same seed always gives the same input. */
import type { AlgorithmId } from "@/algorithms/catalog";
import type { Graph, GraphInput } from "@/types/graph";
import type { Operation, Values } from "@/types/input";
import { firstVertexId, sortedVertices } from "@/utils/graph";
import { autoLayout } from "@/utils/graph-layout";
import { createRandom, randomInt, shuffle } from "@/utils/random";
import { createRandomGraph } from "@/utils/random-graph";

interface GraphOptions {
  readonly vertices?: number;
  readonly edges?: number;
  readonly maxWeight?: number;
  readonly directed?: boolean;
  readonly acyclic?: boolean;
  readonly connected?: boolean;
}

export function sampleGraph(
  seed: number,
  {
    vertices = 6,
    edges = Math.round(vertices * 1.5),
    maxWeight = 1,
    directed = false,
    acyclic = false,
    connected = true,
  }: GraphOptions = {},
): GraphInput {
  const graph: Graph = autoLayout(
    createRandomGraph({
      vertices,
      edges,
      minWeight: 1,
      maxWeight,
      seed,
      directed,
      connected,
      acyclic,
    }),
  );
  return {
    graph,
    source: firstVertexId(graph),
    target: sortedVertices(graph).at(-1)?.id ?? null,
  };
}

export function sampleNumbers(seed: number, length: number, min = 1, max = 30): number[] {
  const random = createRandom(seed);
  return Array.from({ length }, () => randomInt(random, min, max));
}
export function distinctNumbers(seed: number, length: number, min = 1, max = 40): number[] {
  const all = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return shuffle(all, createRandom(seed)).slice(0, length);
}
export function sampleWord(seed: number, length: number, letters = "ABC"): string {
  const random = createRandom(seed);
  return Array.from({ length }, () => letters[randomInt(random, 0, letters.length - 1)]).join("");
}
export const sampleItems = (seed: number, count: number, maxWeight: number) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => ({
    weight: randomInt(random, 1, maxWeight),
    value: randomInt(random, 1, 12),
  }));
};
export const sampleIntervals = (seed: number, count: number, end = 14) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const start = randomInt(random, 0, end - 2);
    return { start, end: Math.min(end, start + randomInt(random, 1, 5)) };
  });
};

const operations = (op: string, values: readonly number[]): Operation[] =>
  values.map((v) => ({ op, args: [v] }));

/** Input for an algorithm that can be practiced, or null when there is no sample for it. */
export function sampleValues(id: AlgorithmId, seed: number): Values | null {
  switch (id) {
    case "bfs":
    case "dfs":
      return { graph: sampleGraph(seed, { vertices: 7, edges: 9 }) };
    case "dijkstra":
    case "prim":
    case "kruskal":
      return { graph: sampleGraph(seed, { maxWeight: 9 }) };
    case "topological-sort":
      return { graph: sampleGraph(seed, { vertices: 7, edges: 9, directed: true, acyclic: true }) };
    case "bubble-sort":
    case "selection-sort":
    case "insertion-sort":
      return { values: sampleNumbers(seed, 6) };
    case "merge-sort":
    case "quick-sort":
      return { values: distinctNumbers(seed, 7) };
    case "binary-search": {
      const values = distinctNumbers(seed, 11, 1, 60).sort((a, b) => a - b);
      const random = createRandom(seed);
      // One in four targets is missing.
      const target =
        random() < 0.25 ? randomInt(random, 1, 60) : (values[randomInt(random, 0, 10)] ?? 1);
      return { values, target };
    }
    case "interval-scheduling":
      return { intervals: sampleIntervals(seed, 7) };
    case "weighted-interval-scheduling": {
      const random = createRandom(seed + 1);
      return {
        intervals: sampleIntervals(seed, 6).map((i) => ({ ...i, weight: randomInt(random, 1, 9) })),
      };
    }
    case "knapsack":
      return { items: sampleItems(seed, 3, 4), capacity: 5 };
    case "coin-change": {
      const coins = distinctNumbers(seed, 2, 2, 6);
      return { coins: [1, ...coins].sort((a, b) => a - b), amount: 10 };
    }
    case "longest-common-subsequence":
      return { a: sampleWord(seed, 4), b: sampleWord(seed + 1000, 4) };
    case "edit-distance":
      return { a: sampleWord(seed, 4, "abcd"), b: sampleWord(seed + 1000, 4, "abcd") };
    case "binary-search-tree":
      return { log: operations("insert", distinctNumbers(seed, 9, 1, 60)) };
    case "binary-heap":
      return { log: operations("insert", distinctNumbers(seed, 9, 1, 60)) };
    case "union-find":
      return { strategy: "rank", compress: true, log: sampleUnions(seed, 8, 7) };
    default:
      return null;
  }
}

/** Unions of random pairs. The first ones build several sets before they are merged. */
export function sampleUnions(seed: number, elements: number, unions: number): Operation[] {
  const random = createRandom(seed);
  const order = shuffle(
    Array.from({ length: elements }, (_, i) => i),
    random,
  );
  const pairs: [number, number][] = [];
  for (let i = 0; i + 1 < elements; i += 2) pairs.push([order[i] ?? 0, order[i + 1] ?? 1]);
  while (pairs.length < unions) {
    const a = randomInt(random, 0, elements - 1);
    const b = randomInt(random, 0, elements - 1);
    if (a !== b) pairs.push([a, b]);
  }
  return [
    ...operations(
      "make",
      [...order].sort((a, b) => a - b),
    ),
    ...pairs.slice(0, unions).map((args) => ({ op: "union", args })),
  ];
}
