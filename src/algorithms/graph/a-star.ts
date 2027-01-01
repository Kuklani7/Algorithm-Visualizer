import { defineAlgorithm } from "@/engine/execute";
import type { GridInput } from "@/types/input";
import type { StepInput } from "@/types/step";
import type { GridCell, Tone } from "@/types/view";
import { MinHeap } from "@/utils/min-heap";

const ROWS = 9;
const COLUMNS = 15;
const WALLS = "1,5 2,5 3,5 4,5 5,5 5,4 5,3 3,9 4,9 5,9 6,9 7,9 3,10 3,11".split(" ");
const EXAMPLE: GridInput = {
  walls: Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLUMNS }, (_, c) => WALLS.includes(`${r},${c}`)),
  ),
  start: [4, 2],
  goal: [4, 12],
};

const HEURISTICS: Record<string, (dr: number, dc: number) => number> = {
  manhattan: (dr, dc) => dr + dc,
  euclidean: (dr, dc) => Math.hypot(dr, dc),
  zero: () => 0,
};
const MOVES = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
] as const;
const show = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export const aStar = defineAlgorithm({
  pseudocode: [
    "A-STAR(grid, start, goal)",
    "  g[start] ← 0; f[start] ← h(start)",
    "  OPEN ← {start}; CLOSED ← ∅",
    "  while OPEN is not empty",
    "    u ← cell in OPEN with the smallest f",
    "    if u = goal: return the path",
    "    move u to CLOSED",
    "    for each free neighbor v not in CLOSED",
    "      if g[u] + 1 < g[v]",
    "        g[v] ← g[u] + 1; prev[v] ← u",
    "        f[v] ← g[v] + h(v); add v to OPEN",
    "  return no path",
  ],
  legend: [
    ["frontier", "Open set"],
    ["done", "Closed set"],
    ["current", "Current cell"],
    ["compare", "Neighbor"],
    ["path", "Path"],
  ],
  facts: [
    ["Cost so far", "g(n) counts the moves from the start."],
    ["Estimate", "h(n) guesses the moves left. It is admissible if it never guesses too high."],
    ["Priority", "f(n) = g(n) + h(n), shown in each cell"],
    ["With h = 0", "A* orders cells by g alone, which is exactly Dijkstra's algorithm."],
  ],
  fields: {
    heuristic: {
      type: "select",
      label: "Heuristic",
      default: "manhattan",
      options: [
        { value: "manhattan", label: "Manhattan" },
        { value: "euclidean", label: "Euclidean" },
        { value: "zero", label: "Zero (Dijkstra)" },
      ],
      help: "All three are admissible for four-directional moves, so all find a shortest path.",
    },
    grid: {
      type: "grid",
      label: "Grid",
      default: EXAMPLE,
      maxRows: 15,
      maxColumns: 24,
      endpoints: true,
    },
  },
  check({ grid: { walls, start, goal } }) {
    if (walls[start[0]]?.[start[1]] !== false || walls[goal[0]]?.[goal[1]] !== false)
      return { message: "The start and target must be on free cells inside the grid." };
    return null;
  },
  run({ grid, heuristic }, recorder) {
    const columns = grid.walls[0]?.length ?? 0;
    const id = (r: number, c: number) => r * columns + c;
    const place = (cell: number) => `(${Math.floor(cell / columns)}, ${cell % columns})`;
    const start = id(...grid.start);
    const goal = id(...grid.goal);
    const estimate = HEURISTICS[heuristic] ?? (() => 0);
    const h = (cell: number) =>
      estimate(
        Math.abs(Math.floor(cell / columns) - grid.goal[0]),
        Math.abs((cell % columns) - grid.goal[1]),
      );

    const g = new Map([[start, 0]]);
    const previous = new Map<number, number>();
    const open = new Set([start]);
    const closed = new Set<number>();
    const tones = new Map<number, Tone>([[start, "frontier"]]);
    // Among equal f, prefer the smaller h: it is closer to the goal.
    const heap = new MinHeap<{ cell: number; f: number; h: number; order: number }>(
      (a, b) => a.f - b.f || a.h - b.h || a.order - b.order,
    );
    let order = 0;
    const push = (cell: number) =>
      heap.push({ cell, f: (g.get(cell) ?? 0) + h(cell), h: h(cell), order: order++ });
    push(start);

    const step = (details: Omit<StepInput, "views">, cell?: number) =>
      recorder.step(() => ({
        ...details,
        ...(cell !== undefined && {
          vars: {
            cell: place(cell),
            "g(n)": g.get(cell) ?? 0,
            "h(n)": show(h(cell)),
            "f(n)": show((g.get(cell) ?? 0) + h(cell)),
          },
        }),
        counters: { "open cells": open.size, "closed cells": closed.size },
        views: [
          {
            kind: "grid",
            title: "Grid",
            slot: "stage",
            cells: grid.walls.map((row, r) =>
              row.map((_, c): GridCell => {
                const cell_ = id(r, c);
                const cost = g.get(cell_);
                const tone = tones.get(cell_) ?? "idle";
                if (cost === undefined) return { tone };
                return {
                  tone,
                  text: show(cost + h(cell_)),
                  note: `Cell ${place(cell_)}: g = ${cost}, h = ${show(h(cell_))}, f = ${show(cost + h(cell_))}`,
                };
              }),
            ),
          },
          {
            kind: "sequence",
            title: "Open set",
            hint: "cell: f, smallest first",
            items: heap
              .toSorted()
              .filter((e) => open.has(e.cell))
              .slice(0, 12)
              .map((e) => ({
                id: `${e.cell}-${e.order}`,
                label: `${place(e.cell)}: ${show(e.f)}`,
                tone: "frontier",
              })),
          },
        ],
      }));

    step(
      {
        op: "Initialize",
        lines: [1, 2, 3],
        text: `The start cell enters the open set with g = 0 and an estimated ${show(h(start))} moves to go.`,
      },
      start,
    );
    for (let entry = heap.pop(); entry; entry = heap.pop()) {
      const u = entry.cell;
      if (closed.has(u)) continue;
      open.delete(u);
      tones.set(u, "current");
      if (u === goal) {
        const path = [goal];
        for (let at = previous.get(goal); at !== undefined; at = previous.get(at)) path.push(at);
        path.reverse();
        for (const cell of path) tones.set(cell, "path");
        const cost = g.get(goal) ?? 0;
        step(
          {
            op: "Finished",
            lines: [5, 6],
            text: `The goal has the smallest f in the open set. Because the heuristic never overestimates, no other route can be shorter.`,
            result: `Path of ${cost} moves, ${closed.size} cells closed`,
          },
          goal,
        );
        return {
          cost,
          path: path.map((cell) => [Math.floor(cell / columns), cell % columns] as const),
          closed: closed.size,
        };
      }
      closed.add(u);
      step(
        {
          op: "Select cell",
          lines: [5, 6, 7],
          text: `Cell ${place(u)} has the smallest f, ${show(entry.f)}, so it is closed and its neighbors are examined.`,
        },
        u,
      );
      const cost = (g.get(u) ?? 0) + 1;
      const added: number[] = [];
      for (const [dr, dc] of MOVES) {
        const r = Math.floor(u / columns) + dr;
        const c = (u % columns) + dc;
        if (grid.walls[r]?.[c] !== false) continue;
        const v = id(r, c);
        if (closed.has(v) || cost >= (g.get(v) ?? Infinity)) continue;
        g.set(v, cost);
        previous.set(v, u);
        open.add(v);
        push(v);
        tones.set(v, "compare");
        added.push(v);
      }
      step(
        added.length > 0
          ? {
              op: "Expand",
              lines: [8, 9, 10, 11],
              text: `${added.length} ${added.length === 1 ? "neighbor gets" : "neighbors get"} a better path through ${place(u)}, at g = ${cost}.`,
            }
          : {
              op: "Expand",
              lines: [8, 9],
              text: `No neighbor of ${place(u)} gets a better path. Walls and closed cells are skipped.`,
            },
        u,
      );
      for (const v of added) tones.set(v, "frontier");
      tones.set(u, "done");
    }
    step({
      op: "Finished",
      lines: [12],
      text: "The open set is empty and the goal was never reached. Walls separate it from the start.",
      result: "No path exists",
    });
    return { cost: null, path: null, closed: closed.size };
  },
});
