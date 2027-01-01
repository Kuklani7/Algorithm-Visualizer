import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as dc from "@/algorithms/divide-and-conquer";
import * as search from "@/algorithms/searching";
import * as sorts from "@/algorithms/sorting";
import { execute } from "@/engine/execute";
import { silentRecorder as silent } from "@/engine/recorder";
import { ARRAY_SHAPES, generateArray } from "@/utils/random-array";
import { lastStep } from "./helpers";

const ascending = (a: number, b: number) => a - b;
const small = fc.array(fc.integer({ min: -20, max: 19 }), { maxLength: 24 });
const natural = fc.array(fc.integer({ min: 0, max: 9999 }), { maxLength: 24 });
const quick = (pivot: string) => ({
  run: (values: number[]) => sorts.quickSort.run({ values, pivot, seed: 3 }, silent),
  arbitrary: small,
  stable: false,
});

const cases = {
  "Bubble Sort": {
    run: (values: number[]) => sorts.bubbleSort.run({ values }, silent),
    arbitrary: small,
    stable: true,
  },
  "Selection Sort": {
    run: (values: number[]) => sorts.selectionSort.run({ values }, silent),
    arbitrary: small,
    stable: false,
  },
  "Insertion Sort": {
    run: (values: number[]) => sorts.insertionSort.run({ values }, silent),
    arbitrary: small,
    stable: true,
  },
  "Merge Sort": {
    run: (values: number[]) => sorts.mergeSort.run({ values }, silent),
    arbitrary: small,
    stable: true,
  },
  "Heap Sort": {
    run: (values: number[]) => sorts.heapSort.run({ values }, silent),
    arbitrary: small,
    stable: false,
  },
  "Counting Sort": {
    run: (values: number[]) => sorts.countingSort.run({ values }, silent),
    arbitrary: small,
    stable: true,
  },
  "Radix Sort": {
    run: (values: number[]) => sorts.radixSort.run({ values }, silent),
    arbitrary: natural,
    stable: true,
  },
  "Quick Sort, first pivot": quick("first"),
  "Quick Sort, last pivot": quick("last"),
  "Quick Sort, random pivot": quick("random"),
  "Quick Sort, median of three": quick("median"),
};

describe.each(Object.entries(cases))("%s", (_, { run, arbitrary, stable }) => {
  it("sorts and keeps every value, including empty, single and duplicate inputs", () => {
    fc.assert(
      fc.property(arbitrary, (values) => {
        const { values: sorted, origins } = run(values);
        expect(sorted).toEqual([...values].sort(ascending));
        expect([...origins].sort(ascending)).toEqual(values.map((_, i) => i));
        if (stable) {
          for (let i = 1; i < sorted.length; i++) {
            if (sorted[i] === sorted[i - 1])
              expect(origins[i]).toBeGreaterThan(origins[i - 1] ?? -1);
          }
        }
      }),
      { examples: [[[]], [[5]], [[2, 2, 2]], [[3, 1, 2]]] },
    );
  });
});

describe("sorting details", () => {
  it("counts comparisons, swaps and writes separately", () => {
    const counters = (algorithm: typeof sorts.bubbleSort, values: number[]) =>
      lastStep(execute(algorithm, { values }).history).counters;
    expect(counters(sorts.bubbleSort, [3, 2, 1])).toEqual({ comparisons: 3, swaps: 3, writes: 0 });
    expect(counters(sorts.bubbleSort, [1, 2, 3])).toEqual({ comparisons: 2, swaps: 0, writes: 0 });
    expect(counters(sorts.insertionSort, [2, 3, 1])).toEqual({
      comparisons: 3,
      swaps: 0,
      writes: 3,
    });
  });

  it("rejects ranges that counting sort cannot show and negative radix input", () => {
    expect(execute(sorts.countingSort, { values: [-99, 99] }).issue?.message).toContain(
      "range of 199",
    );
    expect(execute(sorts.radixSort, { values: [-1, 4] }).issue).not.toBeNull();
    expect(
      execute(sorts.bubbleSort, { values: Array.from({ length: 25 }, () => 1) }).issue?.message,
    ).toContain("24");
  });

  it("generates reproducible arrays of every shape", () => {
    for (const { value: shape } of ARRAY_SHAPES) {
      const options = { shape, size: 12, min: -5, max: 50, seed: 9 };
      const values = generateArray(options);
      expect(generateArray(options)).toEqual(values);
      expect(values).toHaveLength(12);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(-5);
      expect(Math.max(...values)).toBeLessThanOrEqual(50);
      if (shape === "sorted") expect(values).toEqual([...values].sort(ascending));
    }
  });
});

describe("searching", () => {
  const arrays = fc.array(fc.integer({ min: 0, max: 15 }), { maxLength: 32 });
  const target = fc.integer({ min: -1, max: 16 });

  it("finds a matching index exactly when the target is present", () => {
    fc.assert(
      fc.property(arrays, target, (values, target) => {
        expect(search.linearSearch.run({ values, target }, silent)).toBe(values.indexOf(target));
        const sorted = [...values].sort(ascending);
        for (const algorithm of [search.binarySearch, search.jumpSearch]) {
          const index = algorithm.run({ values: sorted, target }, silent);
          if (sorted.includes(target)) expect(sorted[index]).toBe(target);
          else expect(index).toBe(-1);
        }
      }),
    );
  });

  it("matches reference definitions of both bounds", () => {
    fc.assert(
      fc.property(arrays, target, (values, target) => {
        const sorted = [...values].sort(ascending);
        expect(search.lowerBound.run({ values: sorted, target }, silent)).toBe(
          sorted.filter((v) => v < target).length,
        );
        expect(search.upperBound.run({ values: sorted, target }, silent)).toBe(
          sorted.filter((v) => v <= target).length,
        );
      }),
    );
  });

  it("never reorders unsorted input but offers to", () => {
    const { issue, history } = execute(search.binarySearch, { values: [3, 1, 2], target: 1 });
    expect(history.length).toBe(0);
    expect(issue?.fixes?.[0]?.patch).toEqual({ values: [1, 2, 3] });
  });
});

describe("divide and conquer", () => {
  const nonEmpty = fc.array(fc.integer({ min: -20, max: 20 }), { minLength: 1, maxLength: 16 });

  it("quick select returns the k-th smallest value", () => {
    fc.assert(
      fc.property(
        nonEmpty,
        fc.nat(),
        fc.constantFrom("first", "last", "random", "median"),
        (values, n, pivot) => {
          const k = (n % values.length) + 1;
          expect(dc.quickSelect.run({ values, k, pivot, seed: 1 }, silent)).toBe(
            [...values].sort(ascending)[k - 1],
          );
        },
      ),
    );
    expect(
      execute(dc.quickSelect, { values: [1], k: 2, pivot: "last", seed: 1 }).issue,
    ).not.toBeNull();
  });

  it("counts inversions like the quadratic definition", () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 9 }), { maxLength: 20 }), (values) => {
        const expected = values.reduce(
          (n, a, i) => n + values.slice(i + 1).filter((b) => a > b).length,
          0,
        );
        expect(dc.countInversions.run({ values }, silent)).toBe(expected);
      }),
    );
  });

  it("finds the maximum subarray, even when every value is negative", () => {
    fc.assert(
      fc.property(nonEmpty, (values) => {
        let expected = -Infinity;
        for (let i = 0; i < values.length; i++)
          for (let j = i, sum = 0; j < values.length; j++)
            expected = Math.max(expected, (sum += values[j] ?? 0));
        const { from, to, sum } = dc.maximumSubarray.run({ values }, silent);
        expect(sum).toBe(expected);
        expect(values.slice(from, to + 1).reduce((a, b) => a + b, 0)).toBe(sum);
      }),
    );
  });
});
