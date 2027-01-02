import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as bt from "@/algorithms/backtracking";
import * as strings from "@/algorithms/strings";
import { execute } from "@/engine/execute";
import { silentRecorder as silent } from "@/engine/recorder";
import { lastStep } from "./helpers";

describe("string matching", () => {
  const word = (min: number, max: number) =>
    fc.string({ unit: fc.constantFrom("a", "b"), minLength: min, maxLength: max });

  it("finds every occurrence, overlapping ones included", () => {
    fc.assert(
      fc.property(word(1, 28), word(1, 6), (text, pattern) => {
        fc.pre(pattern.length <= text.length);
        const expected = [...text].flatMap((_, i) => (text.startsWith(pattern, i) ? [i] : []));
        for (const algorithm of Object.values(strings))
          expect(algorithm.run({ text, pattern }, silent)).toEqual(expected);
      }),
      { numRuns: 300 },
    );
  });

  it("refuses a pattern that is empty or longer than the text", () => {
    for (const algorithm of Object.values(strings)) {
      expect(execute(algorithm, { text: "abc", pattern: "" }).issue).not.toBeNull();
      expect(execute(algorithm, { text: "abc", pattern: "abcd" }).issue).not.toBeNull();
    }
  });
});

describe("backtracking", () => {
  it("generates every subset and every permutation once", () => {
    const values = [4, 1, 7, 3];
    const subsets = bt.subsetGeneration.run({ values }, silent);
    expect(subsets).toHaveLength(16);
    expect(new Set(subsets.map((s) => s.join()))).toHaveProperty("size", 16);
    for (const s of subsets) expect(values.filter((v) => s.includes(v))).toEqual(s);
    const orders = bt.permutationGeneration.run({ values }, silent);
    expect(new Set(orders.map((s) => s.join()))).toHaveProperty("size", 24);
    expect(orders).toHaveLength(24);
    for (const s of orders)
      expect([...s].sort((a, b) => a - b)).toEqual([...values].sort((a, b) => a - b));
  });

  it("places queens that do not attack each other, and finds all solutions", () => {
    const known = [1, 0, 0, 2, 10, 4];
    known.forEach((count, i) =>
      expect(bt.nQueens.run({ size: i + 1, goal: "all" }, silent)).toHaveLength(count),
    );
    for (let size = 4; size <= 8; size++) {
      const [queens = []] = bt.nQueens.run({ size, goal: "first" }, silent);
      expect(queens).toHaveLength(size);
      queens.forEach((a, i) =>
        queens.slice(i + 1).forEach((b, d) => {
          expect(a).not.toBe(b);
          expect(Math.abs(a - b)).not.toBe(d + 1);
        }),
      );
    }
  });

  it("solves a Sudoku according to the rules and keeps the given digits", () => {
    const given = bt.sudoku.fields.board.default;
    const solved = bt.sudoku.run({ board: given }, silent);
    if (!solved) throw new Error("The example has a solution");
    const cells = solved as readonly (readonly number[])[];
    const digits = "123456789";
    const sorted = (list: number[]) => list.sort().join("");
    for (let i = 0; i < 9; i++) {
      expect(sorted([...(cells[i] ?? [])])).toBe(digits);
      expect(sorted(cells.map((row) => row[i] ?? 0))).toBe(digits);
      const [r, c] = [Math.floor(i / 3) * 3, (i % 3) * 3];
      expect(sorted(cells.slice(r, r + 3).flatMap((row) => row.slice(c, c + 3)))).toBe(digits);
    }
    given.forEach((row, r) =>
      row.forEach((digit, c) => digit && expect(cells[r]?.[c]).toBe(digit)),
    );
    const { history } = execute(bt.sudoku, { board: given });
    expect(history.length).toBeLessThan(2000);
    expect(history.summaries.some((s) => /back|undo/i.test(s.op))).toBe(true);
  });

  it("reports a Sudoku and a board size without a solution", () => {
    const board = [
      [1, 2, 3, 0],
      [0, 0, 0, 4],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    expect(bt.sudoku.run({ board }, silent)).toBeNull();
    expect(lastStep(execute(bt.nQueens, { size: 3, goal: "first" }).history).result).toMatch(/no/i);
  });
});
