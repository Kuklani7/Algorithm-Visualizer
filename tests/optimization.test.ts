import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as dp from "@/algorithms/dynamic-programming";
import * as greedy from "@/algorithms/greedy";
import { decodeHuffman } from "@/algorithms/greedy/huffman-coding";
import { parseRequests } from "@/algorithms/greedy/offline-caching";
import { execute } from "@/engine/execute";
import { silentRecorder as silent } from "@/engine/recorder";
import type { Row } from "@/types/input";
import { MinHeap } from "@/utils/min-heap";

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
/** Every subset of the indices 0 to n − 1. */
const subsets = (n: number) =>
  Array.from({ length: 1 << n }, (_, mask) =>
    Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i)),
  );
const increasing = (list: readonly number[]) =>
  list.every((v, i) => i === 0 || v > (list[i - 1] ?? v));

describe("dynamic programming agrees with brute force", () => {
  it("Fibonacci: all four methods agree, and memoization makes fewer calls", () => {
    for (let n = 0; n <= 8; n++) {
      const values = ["naive", "memo", "table", "rolling"].map((method) =>
        dp.fibonacci.run({ n, method }, silent),
      );
      expect(new Set(values.map((v) => v.value)).size).toBe(1);
    }
    expect(dp.fibonacci.run({ n: 20, method: "table" }, silent).value).toBe(6765);
    expect(dp.fibonacci.run({ n: 8, method: "naive" }, silent).calls).toBe(67);
    expect(dp.fibonacci.run({ n: 8, method: "memo" }, silent).calls).toBe(15);
    expect(execute(dp.fibonacci, { n: 9, method: "naive" }).issue).not.toBeNull();
  });

  it("climbing stairs", () => {
    const count = (n: number): number => (n < 0 ? 0 : n === 0 ? 1 : count(n - 1) + count(n - 2));
    for (let n = 0; n <= 15; n++) expect(dp.climbingStairs.run({ n }, silent)).toBe(count(n));
  });

  it("house robber", () => {
    fc.assert(
      fc.property(fc.array(fc.nat(20), { maxLength: 9 }), (values) => {
        const { total, chosen } = dp.houseRobber.run({ values }, silent);
        const valid = (list: number[]) =>
          list.every((h, i) => i === 0 || h - (list[i - 1] ?? 0) > 1);
        expect(valid(chosen)).toBe(true);
        expect(sum(chosen.map((i) => values[i] ?? 0))).toBe(total);
        expect(total).toBe(
          Math.max(
            ...subsets(values.length)
              .filter(valid)
              .map((s) => sum(s.map((i) => values[i] ?? 0))),
          ),
        );
      }),
    );
  });

  it("0/1 knapsack", () => {
    const items = fc.array(
      fc.record({ weight: fc.integer({ min: 1, max: 9 }), value: fc.nat(20) }),
      { maxLength: 7 },
    );
    fc.assert(
      fc.property(items, fc.nat(20), (items, capacity) => {
        const { total, chosen } = dp.knapsack.run({ items, capacity }, silent);
        const weigh = (s: number[]) => sum(s.map((i) => items[i]?.weight ?? 0));
        const value = (s: number[]) => sum(s.map((i) => items[i]?.value ?? 0));
        expect(weigh(chosen)).toBeLessThanOrEqual(capacity);
        expect(value(chosen)).toBe(total);
        expect(total).toBe(
          Math.max(
            ...subsets(items.length)
              .filter((s) => weigh(s) <= capacity)
              .map(value),
          ),
        );
      }),
    );
  });

  it("subset sum", () => {
    fc.assert(
      fc.property(fc.array(fc.nat(12), { maxLength: 7 }), fc.nat(30), (values, target) => {
        const chosen = dp.subsetSum.run({ values, target }, silent);
        const total = (s: number[]) => sum(s.map((i) => values[i] ?? 0));
        expect(chosen !== null).toBe(subsets(values.length).some((s) => total(s) === target));
        if (chosen) expect(total(chosen)).toBe(target);
      }),
    );
  });

  it("coin change", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 9 }), { minLength: 1, maxLength: 4 }),
        fc.nat(25),
        (coins, amount) => {
          let reached = new Set([0]);
          let count = 0;
          while (!reached.has(amount) && count <= amount) {
            reached = new Set(
              [...reached].flatMap((a) => coins.map((c) => a + c)).filter((a) => a <= amount),
            );
            count++;
          }
          const used = dp.coinChange.run({ coins, amount }, silent);
          expect(used?.length ?? null).toBe(reached.has(amount) ? count : null);
          if (used) {
            expect(sum(used)).toBe(amount);
            expect(used.every((c) => coins.includes(c))).toBe(true);
          }
        },
      ),
    );
  });

  it("longest increasing subsequence", () => {
    fc.assert(
      fc.property(fc.array(fc.nat(12), { maxLength: 9 }), (values) => {
        const pick = (s: number[]) => s.map((i) => values[i] ?? 0);
        const { length, indices } = dp.longestIncreasingSubsequence.run({ values }, silent);
        expect(increasing(indices) && increasing(pick(indices))).toBe(true);
        expect(indices).toHaveLength(length);
        expect(length).toBe(
          Math.max(
            ...subsets(values.length)
              .filter((s) => increasing(pick(s)))
              .map((s) => s.length),
          ),
        );
      }),
    );
  });

  const word = fc.string({ unit: fc.constantFrom("a", "b", "c"), maxLength: 7 });
  const isSubsequence = (part: string, whole: string) => {
    let at = 0;
    for (const c of whole) if (c === part[at]) at++;
    return at === part.length;
  };

  it("longest common subsequence", () => {
    fc.assert(
      fc.property(word, word, (a, b) => {
        const lcs = dp.longestCommonSubsequence.run({ a, b }, silent);
        expect(isSubsequence(lcs, a) && isSubsequence(lcs, b)).toBe(true);
        const best = Math.max(
          ...subsets(a.length)
            .map((s) => s.map((i) => a[i]).join(""))
            .filter((s) => isSubsequence(s, b))
            .map((s) => s.length),
        );
        expect(lcs.length).toBe(best);
      }),
    );
  });

  it("edit distance, whose edits really transform A into B", () => {
    const recursive = (a: string, b: string): number =>
      !a || !b
        ? a.length + b.length
        : a[0] === b[0]
          ? recursive(a.slice(1), b.slice(1))
          : 1 +
            Math.min(
              recursive(a.slice(1), b),
              recursive(a, b.slice(1)),
              recursive(a.slice(1), b.slice(1)),
            );
    fc.assert(
      fc.property(
        word.filter((w) => w.length < 6),
        word.filter((w) => w.length < 6),
        (a, b) => {
          const { distance, edits } = dp.editDistance.run({ a, b }, silent);
          expect(distance).toBe(recursive(a, b));
          expect(edits.filter((e) => e.kind !== "keep")).toHaveLength(distance);
          expect(
            edits
              .filter((e) => e.kind !== "insert")
              .map((e) => e.text.split(" ")[1])
              .join(""),
          ).toBe(a);
          expect(
            edits
              .filter((e) => e.kind !== "delete")
              .map((e) => e.text.split(" ").at(-1))
              .join(""),
          ).toBe(b);
        },
      ),
    );
    expect(dp.editDistance.run({ a: "kitten", b: "sitting" }, silent).distance).toBe(3);
  });

  it("unique paths and minimum path sum", () => {
    const grid = fc
      .tuple(fc.integer({ min: 1, max: 5 }), fc.integer({ min: 1, max: 5 }))
      .chain(([r, c]) =>
        fc.array(fc.array(fc.nat(9), { minLength: c, maxLength: c }), {
          minLength: r,
          maxLength: r,
        }),
      );
    fc.assert(
      fc.property(grid, (costs) => {
        const [rows, columns] = [costs.length, costs[0]?.length ?? 0];
        const walls = costs.map((row) => row.map((v) => v > 7));
        const paths = (r: number, c: number): number =>
          r >= rows || c >= columns || walls[r]?.[c]
            ? 0
            : r === rows - 1 && c === columns - 1
              ? 1
              : paths(r + 1, c) + paths(r, c + 1);
        const cheapest = (r: number, c: number): number => {
          if (r >= rows || c >= columns) return Infinity;
          const own = costs[r]?.[c] ?? 0;
          return r === rows - 1 && c === columns - 1
            ? own
            : own + Math.min(cheapest(r + 1, c), cheapest(r, c + 1));
        };
        expect(
          dp.uniquePaths.run(
            { grid: { walls, start: [0, 0], goal: [rows - 1, columns - 1] } },
            silent,
          ),
        ).toBe(paths(0, 0));
        const { total, path } = dp.minimumPathSum.run({ costs }, silent);
        expect(total).toBe(cheapest(0, 0));
        expect(sum(path.map(([r, c]) => costs[r]?.[c] ?? 0))).toBe(total);
        expect(path).toHaveLength(rows + columns - 1);
      }),
    );
  });
});

const intervals = fc
  .array(
    fc.record({
      start: fc.nat(12),
      length: fc.integer({ min: 1, max: 6 }),
      weight: fc.integer({ min: 1, max: 9 }),
    }),
    { maxLength: 7 },
  )
  .map((list) =>
    list.map(({ start, length, weight }): Row => ({ start, end: start + length, weight })),
  );
const compatible = (rows: readonly Row[], chosen: readonly number[]) =>
  chosen.every((i, k) =>
    chosen
      .slice(k + 1)
      .every(
        (j) =>
          (rows[i]?.end ?? 0) <= (rows[j]?.start ?? 0) ||
          (rows[j]?.end ?? 0) <= (rows[i]?.start ?? 0),
      ),
  );

describe("scheduling agrees with exhaustive search", () => {
  it("weighted interval scheduling", () => {
    fc.assert(
      fc.property(intervals, (rows) => {
        const weight = (s: readonly number[]) => sum(s.map((i) => rows[i]?.weight ?? 0));
        const { total, chosen } = dp.weightedIntervalScheduling.run({ intervals: rows }, silent);
        expect(compatible(rows, chosen)).toBe(true);
        expect(weight(chosen)).toBe(total);
        expect(total).toBe(
          Math.max(
            ...subsets(rows.length)
              .filter((s) => compatible(rows, s))
              .map(weight),
          ),
        );
      }),
    );
  });

  it("interval scheduling selects the most intervals", () => {
    fc.assert(
      fc.property(intervals, (rows) => {
        const chosen = greedy.intervalScheduling.run({ intervals: rows }, silent);
        expect(compatible(rows, chosen)).toBe(true);
        expect(chosen).toHaveLength(
          Math.max(
            ...subsets(rows.length)
              .filter((s) => compatible(rows, s))
              .map((s) => s.length),
          ),
        );
      }),
    );
    expect(
      execute(greedy.intervalScheduling, { intervals: [{ start: 3, end: 3 }] }).issue,
    ).not.toBeNull();
  });

  it("interval partitioning uses as many rooms as the maximum overlap", () => {
    fc.assert(
      fc.property(intervals, (rows) => {
        const { rooms } = greedy.intervalPartitioning.run({ intervals: rows }, silent);
        const overlap = Math.max(
          0,
          ...Array.from(
            { length: 20 },
            (_, t) => rows.filter((r) => (r.start ?? 0) <= t && t < (r.end ?? 0)).length,
          ),
        );
        expect(rooms).toHaveLength(overlap);
        expect(rooms.flat().sort()).toEqual(rows.map((_, i) => i));
        for (const room of rooms) expect(compatible(rows, room)).toBe(true);
      }),
    );
  });

  it("minimizing lateness matches the best order", () => {
    const permutations = (list: number[]): number[][] =>
      list.length === 0
        ? [[]]
        : list.flatMap((x) => permutations(list.filter((y) => y !== x)).map((p) => [x, ...p]));
    fc.assert(
      fc.property(
        fc.array(fc.record({ time: fc.integer({ min: 1, max: 6 }), deadline: fc.nat(15) }), {
          minLength: 1,
          maxLength: 5,
        }),
        (jobs) => {
          const lateness = (order: number[]) => {
            let t = 0;
            return Math.max(
              ...order.map((i) => (t += jobs[i]?.time ?? 0) - (jobs[i]?.deadline ?? 0)),
            );
          };
          expect(greedy.minimizeLateness.run({ jobs }, silent).maximum).toBe(
            Math.min(...permutations(jobs.map((_, i) => i)).map(lateness)),
          );
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe("other greedy algorithms", () => {
  it("fractional knapsack is at least as good as any whole selection and respects capacity", () => {
    const items = fc.array(
      fc.record({ weight: fc.integer({ min: 1, max: 9 }), value: fc.nat(20) }),
      { maxLength: 6 },
    );
    fc.assert(
      fc.property(items, fc.nat(20), (items, capacity) => {
        const { total, fractions } = greedy.fractionalKnapsack.run({ items, capacity }, silent);
        const used = sum(items.map((item, i) => item.weight * (fractions[i] ?? 0)));
        expect(used).toBeCloseTo(Math.min(capacity, sum(items.map((i) => i.weight))));
        expect(sum(items.map((item, i) => item.value * (fractions[i] ?? 0)))).toBeCloseTo(total);
        expect(total + 1e-9).toBeGreaterThanOrEqual(
          dp.knapsack.run({ items, capacity }, silent).total,
        );
        // Optimal exactly when no taken item has a worse ratio than one left (partly) behind.
        items.forEach((a, i) =>
          items.forEach((b, j) => {
            if ((fractions[i] ?? 0) > 0 && (fractions[j] ?? 0) < 1)
              expect(a.value * b.weight).toBeGreaterThanOrEqual(b.value * a.weight);
          }),
        );
      }),
    );
  });

  it("Huffman codes are prefix-free, optimal and round-trip", () => {
    fc.assert(
      fc.property(fc.string({ unit: fc.constantFrom(..."abcde fé🙂"), maxLength: 40 }), (text) => {
        const { codes, encoded, decoded } = greedy.huffmanCoding.run({ text }, silent);
        expect(decoded).toBe(text);
        expect(decodeHuffman(codes, encoded)).toBe(text);
        const list = [...codes.values()];
        list.forEach((a, i) =>
          list.forEach((b, j) => i !== j && expect(b.startsWith(a)).toBe(false)),
        );
        // The optimal cost is the sum of all merged weights.
        const counts = [...codes.keys()].map((s) => [...text].filter((c) => c === s).length);
        const heap = new MinHeap<number>((a, b) => a - b);
        counts.forEach((c) => heap.push(c));
        let cost = counts.length === 1 ? (counts[0] ?? 0) : 0;
        while (heap.size > 1) {
          const merged = (heap.pop() ?? 0) + (heap.pop() ?? 0);
          cost += merged;
          heap.push(merged);
        }
        expect(encoded.length).toBe(cost);
      }),
      { examples: [[""], ["aaaa"], ["ab"]] },
    );
  });

  it("offline caching has as few misses as any strategy", () => {
    const optimal = (list: string[], capacity: number, cache: string[] = []): number => {
      const [next, ...rest] = list;
      if (next === undefined) return 0;
      if (cache.includes(next)) return optimal(rest, capacity, cache);
      if (cache.length < capacity) return 1 + optimal(rest, capacity, [...cache, next]);
      return (
        1 +
        Math.min(
          ...cache.map((victim) =>
            optimal(rest, capacity, [...cache.filter((c) => c !== victim), next]),
          ),
        )
      );
    };
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom("a", "b", "c", "d"), { maxLength: 10 }),
        fc.integer({ min: 1, max: 3 }),
        (list, capacity) => {
          const { hits, misses } = greedy.offlineCaching.run(
            { requests: list.join(" "), capacity },
            silent,
          );
          expect(misses).toBe(optimal(list, capacity));
          expect(hits + misses).toBe(list.length);
        },
      ),
    );
    expect(parseRequests(" a, b  c,")).toEqual(["a", "b", "c"]);
  });
});

describe("cutting, splitting and partitioning agree with brute force", () => {
  it("unbounded knapsack", () => {
    const item = fc.record({ weight: fc.integer({ min: 1, max: 6 }), value: fc.nat(9) });
    fc.assert(
      fc.property(fc.array(item, { maxLength: 4 }), fc.nat(12), (items, capacity) => {
        const best = (left: number): number =>
          Math.max(
            0,
            ...items.map((i) => (i.weight <= left ? i.value + best(left - i.weight) : 0)),
          );
        const answer = dp.unboundedKnapsack.run({ items, capacity }, silent);
        expect(answer.best).toBe(best(capacity));
        expect(sum(answer.used.map((u) => u.value))).toBe(answer.best);
        expect(sum(answer.used.map((u) => u.size))).toBeLessThanOrEqual(capacity);
      }),
    );
  });

  it("rod cutting", () => {
    fc.assert(
      fc.property(fc.array(fc.nat(30), { minLength: 1, maxLength: 9 }), (prices) => {
        const best = (n: number): number =>
          n === 0
            ? 0
            : Math.max(...Array.from({ length: n }, (_, i) => (prices[i] ?? 0) + best(n - i - 1)));
        const answer = dp.rodCutting.run({ prices }, silent);
        expect(answer.best).toBe(best(prices.length));
        expect(sum(answer.used.map((u) => u.value))).toBe(answer.best);
        expect(sum(answer.used.map((u) => u.size))).toBeLessThanOrEqual(prices.length);
      }),
    );
  });

  it("partition into equal sums", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 15 }), { minLength: 1, maxLength: 8 }),
        (values) => {
          const half = sum(values) / 2;
          const exists = subsets(values.length).some(
            (s) => sum(s.map((i) => values[i] ?? 0)) === half,
          );
          const part = dp.partitionEqualSubsetSum.run({ values }, silent);
          expect(part !== null).toBe(exists);
          if (!part) return;
          expect(new Set(part).size).toBe(part.length);
          expect(sum(part.map((i) => values[i] ?? 0))).toBe(half);
        },
      ),
    );
  });

  it("matrix chain multiplication", () => {
    expect(dp.matrixChainMultiplication.run({ sizes: [10, 30, 5, 60] }, silent).cost).toBe(4500);
    expect(
      dp.matrixChainMultiplication.run({ sizes: [30, 35, 15, 5, 10, 20, 25] }, silent).cost,
    ).toBe(15125);
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 9 }), { minLength: 2, maxLength: 7 }),
        (sizes) => {
          const best = (i: number, j: number): number =>
            j - i < 2
              ? 0
              : Math.min(
                  ...Array.from({ length: j - i - 1 }, (_, n) => {
                    const k = i + 1 + n;
                    return (
                      best(i, k) + best(k, j) + (sizes[i] ?? 0) * (sizes[k] ?? 0) * (sizes[j] ?? 0)
                    );
                  }),
                );
          expect(dp.matrixChainMultiplication.run({ sizes }, silent).cost).toBe(
            best(0, sizes.length - 1),
          );
        },
      ),
    );
  });

  it("longest palindromic subsequence", () => {
    const text = fc.string({ unit: fc.constantFrom("a", "b", "c"), minLength: 1, maxLength: 9 });
    fc.assert(
      fc.property(text, (text) => {
        const found = dp.longestPalindromicSubsequence.run({ text }, silent);
        const palindromes = subsets(text.length)
          .map((s) => s.map((i) => text[i]).join(""))
          .filter((s) => s === [...s].reverse().join(""));
        expect(palindromes).toContain(found);
        expect(found).toHaveLength(Math.max(...palindromes.map((s) => s.length)));
      }),
    );
  });
});
