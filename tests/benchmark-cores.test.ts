import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { unionFind } from "@/algorithms/data-structures";
import { fibonacci, knapsack, longestCommonSubsequence } from "@/algorithms/dynamic-programming";
import * as visual from "@/algorithms/graph";
import * as searching from "@/algorithms/searching";
import * as sorting from "@/algorithms/sorting";
import { FAMILIES, getFamily } from "@/benchmark/families";
import * as dynamic from "@/benchmark/raw/dynamic";
import * as raw from "@/benchmark/raw/graph";
import * as rawSearch from "@/benchmark/raw/searches";
import * as sorts from "@/benchmark/raw/sorts";
import { disjointSets } from "@/benchmark/raw/union-find";
import { createOps } from "@/benchmark/types";
import { edgeCount, generateGraph, generateNumbers } from "@/benchmark/datasets";
import { execute } from "@/engine/execute";
import { replayAll } from "@/compare/groups";
import { silentRecorder } from "@/engine/recorder";
import type { AlgorithmModule } from "@/types/algorithm";
import type { GraphInput } from "@/types/graph";
import type { Operation } from "@/types/input";
import { createEdge } from "@/utils/graph";

const LETTERS = "ABCDEFGHIJ";

describe("sorts without visualization", () => {
  const cases = [
    ["bubble", sorts.bubble, sorting.bubbleSort, {}],
    ["selection", sorts.selection, sorting.selectionSort, {}],
    ["insertion", sorts.insertion, sorting.insertionSort, {}],
    ["merge", sorts.merge, sorting.mergeSort, {}],
    ["heap", sorts.heap, sorting.heapSort, {}],
    ["counting", sorts.counting, sorting.countingSort, {}],
    ["radix", sorts.radix, sorting.radixSort, {}],
    ["quick, first", sorts.quick("first"), sorting.quickSort, { pivot: "first", seed: 1 }],
    ["quick, last", sorts.quick("last"), sorting.quickSort, { pivot: "last", seed: 1 }],
    ["quick, median", sorts.quick("median"), sorting.quickSort, { pivot: "median", seed: 1 }],
  ] as const;
  it.each(cases)("%s sort does exactly what its visualization shows", (_, run, module, fixed) => {
    const algorithm: AlgorithmModule = module;
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 30 }), { maxLength: 18 }), (values) => {
        const { history } = execute(algorithm, { values, ...fixed });
        const counters = history.at(history.length - 1)?.counters ?? {};
        const ops = createOps();
        const sorted = run(Int32Array.from(values), ops);
        expect([...sorted]).toEqual([...values].sort((a, b) => a - b));
        expect([ops.comparisons, ops.swaps, ops.writes]).toEqual([
          counters.comparisons,
          counters.swaps,
          counters.writes,
        ]);
        // Counting must not change the result.
        expect([...run(Int32Array.from(values), null)]).toEqual([...sorted]);
      }),
      { numRuns: 60 },
    );
  });

  it("reports the depth of the full recursion tree", () => {
    for (const pivot of ["first", "last", "median"] as const)
      fc.assert(
        fc.property(
          fc.array(fc.integer({ min: 0, max: 30 }), { minLength: 1, maxLength: 18 }),
          (values) => {
            const ops = createOps();
            sorts.quick(pivot)(Int32Array.from(values), ops);
            const shown = sorting.quickSort.run({ values, pivot, seed: 1 }, silentRecorder);
            expect(ops.depth).toBe(shown.depth);
          },
        ),
        { numRuns: 40 },
      );
  });

  it("survives the worst pivots without overflowing the stack", () => {
    const values = Int32Array.from({ length: 12_000 }, (_, i) => i);
    expect(sorts.quick("last")(values.slice(), null)).toEqual(values);
  });

  it("makes the median of three quadratic on the data built for it", () => {
    const options = { distribution: "median-worst", density: 0, seed: 1 };
    for (const n of [9, 50, 51, 2000]) {
      const values = generateNumbers(n, options);
      expect(new Set(values).size).toBe(n);
      const ops = createOps();
      sorts.quick("median")(values, ops);
      expect(ops.comparisons).toBeGreaterThan(n ** 2 / 5);
      expect([...values]).toEqual(Array.from({ length: n }, (_, i) => i));
    }
  });
});

describe("searches without visualization", () => {
  it.each([
    ["linear", rawSearch.linear, searching.linearSearch],
    ["binary", rawSearch.binary, searching.binarySearch],
    ["jump", rawSearch.jump, searching.jumpSearch],
    ["lower bound", rawSearch.bound(true), searching.lowerBound],
    ["upper bound", rawSearch.bound(false), searching.upperBound],
  ] as const)("%s", (_, run, module) => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 40 }), { maxLength: 24 }),
        fc.integer({ min: -1, max: 41 }),
        (unsorted, target) => {
          const values = [...unsorted].sort((a, b) => a - b);
          const { history } = execute(module, { values, target });
          const ops = createOps();
          const data = { values: Int32Array.from(values), target };
          expect(run(data, ops)).toBe(module.run({ values, target }, silentRecorder));
          expect(ops.comparisons).toBe(history.at(history.length - 1)?.counters?.comparisons);
        },
      ),
    );
  });
});

/** The same graph for both versions. Letters and numbers have the same order. */
const graphs = (directed: boolean, min: number, max: number) =>
  fc
    .record({
      n: fc.integer({ min: 1, max: 9 }),
      picks: fc.array(fc.tuple(fc.nat({ max: 8 }), fc.nat({ max: 8 }), fc.integer({ min, max })), {
        maxLength: 24,
      }),
    })
    .map(({ n, picks }) => {
      const used = new Set<string>();
      const edges = picks.flatMap(([a, b, w]): [number, number, number][] => {
        const [u, v] = [a % n, b % n];
        const key = directed ? `${u},${v}` : `${Math.min(u, v)},${Math.max(u, v)}`;
        if (u === v || used.has(key)) return [];
        used.add(key);
        return [[u, v, w]];
      });
      const name = (v: number) => LETTERS[v] ?? "";
      const input: GraphInput = {
        graph: {
          directed,
          vertices: Array.from({ length: n }, (_, v) => ({
            id: name(v),
            label: name(v),
            x: 0,
            y: 0,
          })),
          edges: edges.map(([u, v, w]) => createEdge(name(u), name(v), w)),
        },
        source: "A",
        target: name(n - 1),
      };
      return { n, input, graph: raw.buildRawGraph(n, directed, edges) };
    });
const distancesOf = (dist: ReadonlyMap<string, number>, n: number) =>
  Array.from({ length: n }, (_, v) => dist.get(LETTERS[v] ?? "") ?? Infinity);

describe("graph algorithms without visualization", () => {
  it("visit vertices in the same order", () => {
    for (const directed of [true, false])
      fc.assert(
        fc.property(graphs(directed, 1, 1), ({ input, graph }) => {
          const names = (order: Int32Array) => [...order].map((v) => LETTERS[v]);
          expect(names(raw.bfs(graph, null).order)).toEqual(
            visual.bfs.run({ graph: input }, silentRecorder).order,
          );
          expect(names(raw.dfs(graph, null).order)).toEqual(
            visual.dfs.run({ graph: input }, silentRecorder).order,
          );
        }),
      );
  });

  it("find the same distances, and count relaxations the same way", () => {
    for (const directed of [true, false])
      fc.assert(
        fc.property(graphs(directed, 1, 12), ({ n, input, graph }) => {
          const ops = createOps();
          const shown = visual.dijkstra.run({ graph: input }, silentRecorder);
          const expected = distancesOf(shown.dist, n);
          expect([...raw.dijkstra(graph, ops).dist]).toEqual(expected);
          const { history } = execute(visual.dijkstra, { graph: input });
          const counters = history.at(history.length - 1)?.counters;
          expect(ops.edges).toBe(counters?.relaxations);
          expect([...raw.bellmanFord(graph, null).dist]).toEqual(expected);
          expect([...raw.repeatedDijkstra(graph, null).matrix]).toEqual([
            ...raw.floydWarshall(graph, null).matrix,
          ]);
          expect([...raw.floydWarshall(graph, null).matrix.slice(0, n)]).toEqual(expected);
        }),
      );
  });

  it("handle 0-1 weights", () => {
    fc.assert(
      fc.property(graphs(true, 0, 1), ({ n, input, graph }) => {
        const shown = visual.zeroOneBfs.run({ graph: input }, silentRecorder);
        expect([...raw.zeroOneBfs(graph, null).dist]).toEqual(distancesOf(shown.dist, n));
      }),
    );
  });

  it("build spanning forests of the same weight", () => {
    fc.assert(
      fc.property(graphs(false, 1, 9), ({ input, graph }) => {
        const shown = visual.kruskal.run({ graph: input }, silentRecorder);
        const expected = { total: shown.total, edges: shown.edges.length };
        expect(raw.kruskal(graph, null)).toEqual(expected);
        expect(raw.prim(graph, null)).toEqual(expected);
      }),
    );
  });

  it("find the same strongly connected components", () => {
    fc.assert(
      fc.property(graphs(true, 1, 1), ({ n, input, graph }) => {
        const shown = visual.tarjan
          .run({ graph: input }, silentRecorder)
          .components.map((c) => [...c].sort().join(""))
          .sort();
        for (const run of [raw.tarjan, raw.kosaraju]) {
          const { component } = run(graph, null);
          const groups = new Map<number, string>();
          for (let v = 0; v < n; v++)
            groups.set(component[v] ?? -1, (groups.get(component[v] ?? -1) ?? "") + LETTERS[v]);
          expect([...groups.values()].sort()).toEqual(shown);
        }
      }),
    );
  });
});

describe("dynamic programs without visualization", () => {
  it("compute the same Fibonacci numbers and call counts", () => {
    const runs = {
      naive: dynamic.fibonacciNaive,
      memo: dynamic.fibonacciMemo,
      table: dynamic.fibonacciTable,
      rolling: dynamic.fibonacciRolling,
    };
    for (let n = 0; n <= 15; n++)
      for (const [method, run] of Object.entries(runs)) {
        const ops = createOps();
        const shown = fibonacci.run({ n, method }, silentRecorder);
        expect(run(n, ops)).toBe(shown.value);
        if (method === "naive" || method === "memo") expect(ops.calls).toBe(shown.calls);
      }
  });
  it("find the same longest common subsequence length", () => {
    const text = fc.string({ unit: fc.constantFrom("a", "b", "c"), maxLength: 10 });
    fc.assert(
      fc.property(text, text, (a, b) => {
        const expected = longestCommonSubsequence.run({ a, b }, silentRecorder).length;
        for (const run of [dynamic.lcsTable, dynamic.lcsRow, dynamic.lcsMemo])
          expect(run({ a, b }, createOps())).toBe(expected);
      }),
    );
  });
  it("find the same knapsack value", () => {
    const item = fc.record({
      weight: fc.integer({ min: 1, max: 9 }),
      value: fc.integer({ min: 1, max: 20 }),
    });
    fc.assert(
      fc.property(
        fc.array(item, { minLength: 1, maxLength: 7 }),
        fc.nat({ max: 20 }),
        (items, capacity) => {
          const expected = knapsack.run({ items, capacity }, silentRecorder).total;
          const data = {
            weight: Int32Array.from(items, (i) => i.weight),
            value: Int32Array.from(items, (i) => i.value),
            capacity,
          };
          expect(dynamic.knapsackTable(data, null)).toBe(expected);
          expect(dynamic.knapsackRow(data, null)).toBe(expected);
        },
      ),
    );
  });
});

it("union-find follows as many links as its visualization", () => {
  const pair = fc.tuple(fc.nat({ max: 7 }), fc.nat({ max: 7 }));
  fc.assert(
    fc.property(
      fc.array(pair, { maxLength: 12 }),
      fc.array(fc.nat({ max: 7 }), { maxLength: 5 }),
      (unions, finds) => {
        const log: Operation[] = [
          ...Array.from({ length: 8 }, (_, x) => ({ op: "make", args: [x] })),
          ...unions.map(([x, y]) => ({ op: "union", args: [x, y] })),
          ...finds.map((x) => ({ op: "find", args: [x] })),
        ];
        for (const useRank of [true, false])
          for (const compress of [true, false]) {
            let links = 0;
            replayAll(unionFind).run(
              { strategy: useRank ? "rank" : "none", compress, log },
              { step: (build) => void (build().op === "Follow parent" && links++) },
            );
            const ops = createOps();
            disjointSets(useRank, compress)(
              {
                n: 8,
                a: Int32Array.from(unions, (u) => u[0]),
                b: Int32Array.from(unions, (u) => u[1]),
                finds: Int32Array.from(finds),
              },
              ops,
            );
            expect(ops.links).toBe(links);
          }
      },
    ),
    { numRuns: 40 },
  );
});

describe("datasets", () => {
  const combinations = FAMILIES.flatMap((f) =>
    f.distributions.map((d) => [f.name, d.label, f, d.id] as const),
  );
  it.each(combinations)(
    "%s, %s: reproducible, and all algorithms agree",
    (_, __, f, distribution) => {
      for (const size of [f.size.min, Math.min(60, f.size.max)]) {
        const options = { distribution, density: 0.3, seed: 42 };
        const data = f.generate(size, options);
        expect(f.generate(size, options)).toEqual(data);
        expect(f.preview(data)).not.toMatch(/undefined|NaN/);
        expect(f.expect(size, options)).toEqual(f.dimensions(data));
        const digests = f.cores
          .filter((c) => !c.unsupported?.[distribution] && size <= (c.maxSize ?? Infinity))
          .map((c) => {
            const before = structuredClone(data);
            const digest = f.digest(c.run(f.copy(data), createOps()), data, c.id);
            expect(data, `${c.name} changed its input`).toEqual(before);
            expect(c.growth(f.dimensions(data), distribution)).toBeGreaterThan(0);
            expect(c.growthLabel(distribution)).not.toBe("");
            return digest;
          });
        expect(new Set(digests).size).toBe(1);
        expect(digests[0]).not.toMatch(/^wrong/);
      }
    },
  );

  it("depends on the seed", () => {
    const at = (seed: number) => generateNumbers(50, { distribution: "uniform", density: 0, seed });
    expect(at(1)).not.toEqual(at(2));
  });

  it("generates graphs with the promised properties", () => {
    for (const density of [0, 0.1, 0.5, 1])
      for (const distribution of ["weighted", "disconnected", "dag", "negative"]) {
        const g = generateGraph(30, { distribution, density, seed: 3 }, true);
        expect(g.from.length).toBe(edgeCount(30, density, true, distribution));
        const reached = raw.bfs(g, null).order.length;
        expect(reached).toBe(distribution === "disconnected" ? 15 : 30);
        if (distribution === "dag") expect(raw.tarjan(g, null).components).toBe(30);
        if (distribution === "negative") {
          expect(g.weight.some((w) => w < 0)).toBe(true);
          const { matrix } = raw.floydWarshall(g, null);
          for (let v = 0; v < 30; v++) expect(matrix[v * 30 + v]).toBe(0);
        }
      }
  });

  it("does not crash on the largest allowed recursion", () => {
    const f = getFamily("lcs");
    const data = f?.generate(1500, { distribution: "different", density: 0, seed: 1 });
    const memo = f?.cores.find((c) => c.id === "lcs-memo");
    expect(memo?.run(data, null)).toBe(0);
  });
});
