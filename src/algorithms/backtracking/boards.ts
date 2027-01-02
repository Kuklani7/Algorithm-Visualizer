import { RecursionTree } from "@/algorithms/shared/recursion-tree";
import { defineAlgorithm } from "@/engine/execute";
import type { Issue } from "@/types/algorithm";
import type { TableCell, TableView, Tone } from "@/types/view";
import { formatList } from "@/utils/format";

const QUEEN = "♛";
const square = (row: number, column: number) => `row ${row + 1}, column ${column + 1}`;

export const nQueens = defineAlgorithm({
  pseudocode: [
    "PLACE(row)",
    "  if row = n: report the board; return",
    "  for column ← 0 to n − 1",
    "    if an earlier queen attacks (row, column): skip it",
    "    place a queen on (row, column)",
    "    PLACE(row + 1)",
    "    remove the queen from (row, column)     backtrack",
  ],
  legend: [
    ["current", "Square being tried"],
    ["done", "Queen"],
    ["bad", "Attacked square and attacker"],
    ["path", "Solution"],
  ],
  facts: [
    [
      "Attack",
      "Queens attack along columns and diagonals. Rows cannot clash, because each row gets one.",
    ],
    ["Diagonals", "Two squares share a diagonal when |row − row'| = |column − column'|."],
  ],
  fields: {
    size: {
      type: "int",
      label: "Board size",
      default: 4,
      min: 1,
      max: 8,
      help: "Listing all solutions is possible up to size 6.",
    },
    goal: {
      type: "select",
      label: "Stop",
      default: "first",
      options: [
        { value: "first", label: "At the first solution" },
        { value: "all", label: "After all solutions" },
      ],
    },
  },
  check({ size, goal }): Issue | null {
    return goal === "all" && size > 6
      ? {
          message: `All solutions of a ${size} × ${size} board would take too many steps to read.`,
          fixes: [
            { label: "Stop at the first solution", patch: { goal: "first" } },
            { label: "Use size 6", patch: { size: 6 } },
          ],
        }
      : null;
  },
  run({ size: n, goal }, recorder) {
    const queens: number[] = [];
    const found: number[][] = [];
    // Rejected squares are shown as branches only where the tree stays readable.
    const showsRejected = n <= 4;
    const tree = new RecursionTree("Decision tree");
    let tests = 0;
    let backtracks = 0;
    const board = (marks: Readonly<Record<string, Tone>> = {}, placed = queens): TableView => ({
      kind: "table",
      title: "Board",
      slot: "stage",
      corner: "",
      columns: Array.from({ length: n }, (_, c) => String(c + 1)),
      rows: Array.from({ length: n }, (_, r) => ({
        label: String(r + 1),
        cells: Array.from({ length: n }, (_, c): TableCell => {
          const isQueen = placed[r] === c;
          const tone = marks[`${r},${c}`] ?? (isQueen ? "done" : "idle");
          return { value: isQueen ? QUEEN : tone === "bad" ? "×" : "", tone };
        }),
      })),
    });
    const step = (
      op: string,
      lines: number[],
      text: string,
      view: TableView,
      vars: Record<string, number>,
      result?: string,
    ) =>
      recorder.step(() => ({
        op,
        lines,
        text,
        ...(result && { result }),
        vars,
        counters: { "squares tried": tests, backtracks, solutions: found.length },
        views: [
          view,
          tree.view(),
          {
            kind: "sequence",
            title: "Solutions, column per row",
            items: found.map((f, i) => ({
              id: String(i),
              label: f.map((c) => c + 1).join(" "),
              tone: "path",
            })),
          },
        ],
      }));
    const place = (row: number): boolean => {
      if (row === n) {
        found.push([...queens]);
        const marks = Object.fromEntries(queens.map((c, r) => [`${r},${c}`, "path" as const]));
        step(
          "Solution",
          [1, 2],
          `All ${n} ${n === 1 ? "queen is" : "queens are"} placed and none attacks another.`,
          board(marks),
          { row },
        );
        return goal === "first";
      }
      for (let column = 0; column < n; column++) {
        tests++;
        const attackers = queens.flatMap((c, r) =>
          c === column || Math.abs(c - column) === row - r ? [r] : [],
        );
        const key = `${row},${column}`;
        if (attackers.length > 0) {
          if (showsRejected) {
            tree.enter(String(column + 1));
            tree.leave("attacked", "bad");
          }
          const marks: Record<string, Tone> = { [key]: "bad" };
          for (const r of attackers) marks[`${r},${queens[r]}`] = "bad";
          step(
            "Reject",
            [3, 4],
            `The square in ${square(row, column)} is attacked by the ${attackers.length === 1 ? "queen" : "queens"} in ${formatList(attackers.map((r) => `row ${r + 1}`))}.`,
            board(marks),
            { row: row + 1, column: column + 1 },
          );
          continue;
        }
        queens.push(column);
        tree.enter(String(column + 1));
        step(
          "Place",
          [5, 6],
          `No queen attacks the square in ${square(row, column)}, so one is placed there.`,
          board({ [key]: "current" }),
          { row: row + 1, column: column + 1 },
        );
        const isDone = place(row + 1);
        tree.leave(undefined, isDone || row + 1 === n ? "path" : "done");
        if (isDone) return true;
        queens.pop();
        backtracks++;
        step(
          "Backtrack",
          [7],
          `Everything that starts with a queen in ${square(row, column)} has been tried. Remove it and go on.`,
          board({ [key]: "compare" }),
          { row: row + 1, column: column + 1 },
        );
      }
      return false;
    };
    tree.enter("start");
    place(0);
    tree.leave();
    const first = found[0];
    step(
      "Finished",
      [1],
      first
        ? goal === "first"
          ? `A solution was found after trying ${tests} squares.`
          : `The search tried ${tests} squares and found every solution.`
        : `Every possibility was tried. ${n} queens cannot be placed on a board of this size.`,
      board(
        first ? Object.fromEntries(first.map((c, r) => [`${r},${c}`, "path" as const])) : {},
        first ?? [],
      ),
      { n },
      found.length === 0
        ? "No solution exists"
        : goal === "first"
          ? `Queens in columns ${first?.map((c) => c + 1).join(", ")}`
          : `${found.length} ${found.length === 1 ? "solution" : "solutions"}`,
    );
    return found;
  },
});

/** Needs a few backtracks even with the fewest-candidates rule. */
const PUZZLE = [
  [2, 0, 0, 0, 8, 0, 3, 0, 0],
  [0, 6, 0, 0, 7, 0, 0, 8, 4],
  [0, 3, 0, 5, 0, 0, 2, 0, 9],
  [0, 0, 0, 1, 0, 5, 4, 0, 8],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [4, 0, 2, 7, 0, 6, 0, 0, 0],
  [3, 0, 1, 0, 0, 7, 0, 4, 0],
  [7, 2, 0, 0, 4, 0, 0, 6, 0],
  [0, 0, 4, 0, 1, 0, 0, 0, 3],
];
type Board = readonly (readonly number[])[];

/** Squares in the same row, column or box that hold `digit`. */
function clashes(cells: Board, row: number, column: number, digit: number): string[] {
  const n = cells.length;
  const box = Math.sqrt(n);
  const found: string[] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if ((r === row && c === column) || cells[r]?.[c] !== digit) continue;
      const sharesBox =
        Math.floor(r / box) === Math.floor(row / box) &&
        Math.floor(c / box) === Math.floor(column / box);
      if (r === row || c === column || sharesBox) found.push(`${r},${c}`);
    }
  return found;
}

export const sudoku = defineAlgorithm({
  pseudocode: [
    "SOLVE(board)",
    "  if no square is empty: report the board; return true",
    "  choose the empty square with the fewest candidates",
    "  for each digit d from 1 to n",
    "    if d is already in the row, column or box: skip it",
    "    write d",
    "    if SOLVE(board): return true",
    "    erase d                               backtrack",
    "  return false",
  ],
  legend: [
    ["idle", "Given"],
    ["current", "Being filled"],
    ["done", "Filled"],
    ["bad", "Dead end"],
  ],
  facts: [
    [
      "Fewest candidates",
      "Choosing the most restricted square first finds dead ends early. The answer does not depend on it, only the number of steps.",
    ],
    ["Boards", "9 × 9 with boxes of 3 × 3, or 4 × 4 with boxes of 2 × 2."],
  ],
  fields: {
    board: {
      type: "matrix",
      label: "Puzzle",
      default: PUZZLE,
      maxRows: 9,
      maxColumns: 9,
      min: 0,
      max: 9,
      help: "0 is an empty square. Use 9 × 9 or 4 × 4.",
    },
  },
  check({ board }): Issue | null {
    const n = board.length;
    if ((n !== 9 && n !== 4) || board.some((row) => row.length !== n))
      return {
        message: "A puzzle needs 9 × 9 or 4 × 4 squares.",
        fixes: [
          { label: "Load the 9 × 9 example", patch: { board: PUZZLE } },
          {
            label: "Load a 4 × 4 example",
            patch: {
              board: [
                [1, 0, 0, 0],
                [0, 0, 3, 0],
                [0, 4, 0, 0],
                [0, 0, 0, 2],
              ],
            },
          },
        ],
      };
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const digit = board[r]?.[c] ?? 0;
        if (digit > n) return { message: `The digit in ${square(r, c)} is larger than ${n}.` };
        if (digit > 0 && clashes(board, r, c, digit).length > 0)
          return {
            message: `The digit ${digit} in ${square(r, c)} appears twice in a row, column or box.`,
          };
      }
    return null;
  },
  run({ board: given }, recorder) {
    const n = given.length;
    const box = Math.sqrt(n);
    const cells = given.map((row) => [...row]);
    let written = 0;
    let backtracks = 0;
    const depth: string[] = [];
    const candidates = (r: number, c: number) =>
      Array.from({ length: n }, (_, i) => i + 1).filter(
        (d) => clashes(cells, r, c, d).length === 0,
      );
    const view = (marks: Readonly<Record<string, Tone>> = {}): TableView => ({
      kind: "table",
      title: "Board",
      slot: "stage",
      corner: "",
      blocks: box,
      columns: Array.from({ length: n }, (_, c) => String(c + 1)),
      rows: cells.map((row, r) => ({
        label: String(r + 1),
        cells: row.map((digit, c): TableCell => ({
          value: digit === 0 ? "" : String(digit),
          tone: marks[`${r},${c}`] ?? (digit === 0 ? "off" : given[r]?.[c] === 0 ? "done" : "idle"),
        })),
      })),
    });
    const step = (
      op: string,
      lines: number[],
      text: string,
      marks: Readonly<Record<string, Tone>> = {},
      vars: Record<string, string | number> = {},
      result?: string,
    ) =>
      recorder.step(() => ({
        op,
        lines,
        text,
        ...(result && { result }),
        vars,
        counters: { "digits written": written, backtracks },
        views: [
          view(marks),
          {
            kind: "sequence",
            title: "Decisions on the current branch",
            items: depth.map((label, i) => ({ id: String(i), label, tone: "done" })),
          },
        ],
      }));
    const solve = (): boolean => {
      let best: { r: number; c: number; digits: number[] } | null = null;
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) {
          if (cells[r]?.[c] !== 0) continue;
          const digits = candidates(r, c);
          if (!best || digits.length < best.digits.length) best = { r, c, digits };
        }
      if (!best) return true;
      const { r, c, digits } = best;
      const row = cells[r];
      const key = `${r},${c}`;
      if (!row || digits.length === 0) {
        step(
          "Dead end",
          [3, 5, 9],
          `No digit fits in ${square(r, c)}. An earlier decision must be wrong.`,
          { [key]: "bad" },
          { candidates: "none" },
        );
        return false;
      }
      for (const digit of digits) {
        row[c] = digit;
        written++;
        depth.push(`${r + 1},${c + 1}: ${digit}`);
        step(
          "Write digit",
          [3, 4, 6],
          digits.length === 1
            ? `Only ${digit} fits in ${square(r, c)}.`
            : `${formatList(digits.map(String))} fit in ${square(r, c)}. Try ${digit}.`,
          { [key]: "current" },
          { candidates: digits.join(" "), d: digit },
        );
        if (solve()) return true;
        row[c] = 0;
        backtracks++;
        depth.pop();
        step(
          "Backtrack",
          [8],
          `${digit} in ${square(r, c)} leads to no solution, so it is erased.`,
          { [key]: "bad" },
          { d: digit },
        );
      }
      return false;
    };
    step("Read puzzle", [1], `${given.flat().filter((d) => d === 0).length} squares are empty.`);
    const isSolved = solve();
    step(
      "Finished",
      isSolved ? [2] : [9],
      isSolved
        ? "Every row, column and box contains each digit once."
        : "Every possibility was tried, so this puzzle has no solution.",
      {},
      {},
      isSolved
        ? `Solved with ${backtracks} ${backtracks === 1 ? "backtrack" : "backtracks"}`
        : "No solution exists",
    );
    return isSolved ? cells : null;
  },
});
