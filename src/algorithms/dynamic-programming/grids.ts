import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { GridCell, GridView, Tone } from "@/types/view";

type Cell = readonly [number, number];
const key = (r: number, c: number) => `${r},${c}`;
const legend: readonly (readonly [Tone, string])[] = [
  ["current", "Being computed"],
  ["compare", "Dependency"],
  ["path", "Optimal path"],
];

function gridView(
  title: string,
  rows: number,
  columns: number,
  cell: (r: number, c: number) => GridCell,
): GridView {
  return {
    kind: "grid",
    title,
    slot: "stage",
    cells: Array.from({ length: rows }, (_, r) =>
      Array.from({ length: columns }, (_, c) => cell(r, c)),
    ),
  };
}

export const uniquePaths = defineAlgorithm({
  pseudocode: [
    "UNIQUE-PATHS(grid)",
    "  for each cell (r, c), row by row",
    "    if the cell is blocked: ways[r][c] ← 0",
    "    else if it is the start: ways[r][c] ← 1",
    "    else ways[r][c] ← ways[r − 1][c] + ways[r][c − 1]",
    "  return the value of the last cell",
  ],
  legend: legend.map(([tone, label]) => [tone, tone === "path" ? "Answer" : label]),
  facts: [
    ["State", "ways[r][c] is the number of paths from the top left to (r, c)."],
    ["Base case", "ways of the start = 1; outside the grid or blocked = 0"],
    ["Recurrence", "ways[r][c] = ways[r−1][c] + ways[r][c−1]"],
  ],
  fields: {
    grid: {
      type: "grid",
      label: "Grid",
      maxRows: 10,
      maxColumns: 12,
      endpoints: false,
      default: {
        walls: Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 7 }, (_, c) => ["1,2", "3,4", "2,5"].includes(key(r, c))),
        ),
        start: [0, 0],
        goal: [4, 6],
      },
      help: "Up to 10 rows by 12 columns.",
    },
  },
  run({ grid: { walls } }, recorder) {
    const rows = walls.length;
    const columns = walls[0]?.length ?? 0;
    const ways = new Map<string, number>();
    const notes = new Map<string, string>();
    const step = (details: Omit<StepInput, "views">, marks: Readonly<Record<string, Tone>> = {}) =>
      recorder.step(() => ({
        ...details,
        views: [
          gridView("Ways to reach each cell", rows, columns, (r, c) => {
            const value = ways.get(key(r, c));
            const tone = marks[key(r, c)] ?? "idle";
            return value === undefined
              ? { tone }
              : { tone, text: String(value), note: notes.get(key(r, c)) ?? "" };
          }),
        ],
      }));
    step({
      op: "Initialize",
      lines: [1],
      text: "Paths start at the top left, end at the bottom right and only move right or down.",
    });
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const [up, left] = [ways.get(key(r - 1, c)) ?? 0, ways.get(key(r, c - 1)) ?? 0];
        const blocked = walls[r]?.[c] === true;
        const isStart = r === 0 && c === 0;
        const value = blocked ? 0 : isStart ? 1 : up + left;
        const formula = `ways[${r}][${c}] = ${up} + ${left} = ${value}`;
        ways.set(key(r, c), value);
        notes.set(
          key(r, c),
          blocked ? `Cell (${r}, ${c}) is blocked: 0 ways` : isStart ? "Start: 1 way" : formula,
        );
        const marks: Record<string, Tone> = {
          ...(r > 0 && { [key(r - 1, c)]: "compare" }),
          ...(c > 0 && { [key(r, c - 1)]: "compare" }),
          [key(r, c)]: "current",
        };
        step(
          {
            op: blocked ? "Blocked" : isStart ? "Start" : "Compute",
            lines: [2, blocked ? 3 : isStart ? 4 : 5],
            text: blocked
              ? `No path can use the blocked cell (${r}, ${c}).`
              : isStart
                ? "There is one way to be at the start."
                : `Every path enters (${r}, ${c}) from above or from the left.`,
            ...(!blocked && !isStart && { formula }),
            vars: { r, c },
          },
          blocked || isStart ? { [key(r, c)]: "current" } : marks,
        );
      }
    }
    const total = ways.get(key(rows - 1, columns - 1)) ?? 0;
    step(
      {
        op: "Finished",
        lines: [6],
        text:
          total === 0
            ? "Blocked cells cut the start off from the goal."
            : "The last cell counts every path across the grid.",
        result: `${total} ${total === 1 ? "path" : "paths"}`,
      },
      { [key(rows - 1, columns - 1)]: "path" },
    );
    return total;
  },
});

export const minimumPathSum = defineAlgorithm({
  pseudocode: [
    "MIN-PATH-SUM(cost)",
    "  best[0][0] ← cost[0][0]",
    "  for each other cell (r, c), row by row",
    "    best[r][c] ← cost[r][c]",
    "        + min(best[r − 1][c], best[r][c − 1])",
    "  walk back from the last cell,",
    "    always to the smaller neighbor",
  ],
  legend,
  facts: [
    ["State", "best[r][c] is the smallest total cost of a path from the top left to (r, c)."],
    ["Base case", "best[0][0] = cost[0][0]"],
    ["Recurrence", "best[r][c] = cost[r][c] + min(best[r−1][c], best[r][c−1])"],
    ["Cells", "Each cell shows its accumulated cost, then its own cost in brackets."],
  ],
  fields: {
    costs: {
      type: "matrix",
      label: "Costs",
      default: [
        [1, 3, 1, 5],
        [1, 5, 1, 2],
        [4, 2, 1, 1],
        [2, 1, 3, 1],
      ],
      maxRows: 8,
      maxColumns: 8,
      min: 0,
      max: 99,
      help: "One row per line, numbers separated by spaces or commas. Up to 8 by 8.",
    },
  },
  run({ costs }, recorder) {
    const rows = costs.length;
    const columns = costs[0]?.length ?? 0;
    const cost = (r: number, c: number) => costs[r]?.[c] ?? 0;
    const best = new Map<string, number>();
    const notes = new Map<string, string>();
    const step = (details: Omit<StepInput, "views">, marks: Readonly<Record<string, Tone>> = {}) =>
      recorder.step(() => ({
        ...details,
        views: [
          gridView("Smallest cost to reach each cell", rows, columns, (r, c) => {
            const value = best.get(key(r, c));
            const tone = marks[key(r, c)] ?? "idle";
            return value === undefined
              ? { tone, text: `(${cost(r, c)})` }
              : { tone, text: `${value} (${cost(r, c)})`, note: notes.get(key(r, c)) ?? "" };
          }),
        ],
      }));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const [up, left] = [best.get(key(r - 1, c)), best.get(key(r, c - 1))];
        const isStart = up === undefined && left === undefined;
        const options = [up, left].filter((v) => v !== undefined);
        const value = cost(r, c) + (isStart ? 0 : Math.min(...options));
        const formula = isStart
          ? `best[0][0] = ${value}`
          : options.length === 1
            ? `best[${r}][${c}] = ${cost(r, c)} + ${options[0]} = ${value}`
            : `best[${r}][${c}] = ${cost(r, c)} + min(${options.join(", ")}) = ${value}`;
        best.set(key(r, c), value);
        notes.set(key(r, c), formula);
        step(
          {
            op: isStart ? "Start" : "Compute",
            lines: isStart ? [1, 2] : [3, 4, 5],
            text: isStart
              ? "Every path pays for the starting cell."
              : options.length === 1
                ? `(${r}, ${c}) can only be entered from ${up === undefined ? "the left" : "above"}.`
                : `Entering (${r}, ${c}) from ${(up ?? 0) <= (left ?? 0) ? "above" : "the left"} is cheapest.`,
            formula,
            vars: { r, c },
          },
          {
            ...(up !== undefined && { [key(r - 1, c)]: "compare" }),
            ...(left !== undefined && { [key(r, c - 1)]: "compare" }),
            [key(r, c)]: "current",
          },
        );
      }
    }
    const path: Cell[] = [[rows - 1, columns - 1]];
    for (let [r, c] = [rows - 1, columns - 1]; r > 0 || c > 0;) {
      if ((best.get(key(r - 1, c)) ?? Infinity) <= (best.get(key(r, c - 1)) ?? Infinity)) r--;
      else c--;
      path.unshift([r, c]);
    }
    const total = best.get(key(rows - 1, columns - 1)) ?? 0;
    step(
      {
        op: "Finished",
        lines: [6, 7],
        text: "Walking back to the cheaper neighbor each time recovers an optimal path.",
        result: `Minimum sum ${total}: ${path.map(([r, c]) => cost(r, c)).join(" + ")}`,
      },
      Object.fromEntries(path.map(([r, c]) => [key(r, c), "path"])),
    );
    return { total, path };
  },
});
