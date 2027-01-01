"use client";

import { Dices, Eraser, Flag, Goal, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { create } from "zustand";
import type { GridField, GridInput } from "@/types/input";
import { createRandom } from "@/utils/random";
import { SizeControls } from "./field-editor";

export type GridTool = "wall" | "start" | "goal";

/** What clicking a cell on the stage does. */
export const useGridTool = create<{ tool: GridTool }>()(() => ({ tool: "wall" }));

const TOOLS = [
  { id: "wall", label: "Draw and remove walls", icon: Square },
  { id: "start", label: "Move the start", icon: Flag },
  { id: "goal", label: "Move the target", icon: Goal },
] as const;

const isAt = ([r, c]: readonly [number, number], row: number, column: number) =>
  r === row && c === column;

/** Applies a tool to a cell. Start and target always stay on free cells. */
export function editGrid(grid: GridInput, tool: GridTool, row: number, column: number): GridInput {
  if (tool !== "wall")
    return grid.walls[row]?.[column] ? grid : { ...grid, [tool]: [row, column] as const };
  if (isAt(grid.start, row, column) || isAt(grid.goal, row, column)) return grid;
  return {
    ...grid,
    walls: grid.walls.map((line, r) =>
      r === row ? line.map((w, c) => (c === column ? !w : w)) : line,
    ),
  };
}

function resizeGrid(grid: GridInput, rows: number, columns: number, endpoints: boolean): GridInput {
  const clamp = ([r, c]: readonly [number, number]) =>
    [Math.min(r, rows - 1), Math.min(c, columns - 1)] as const;
  const start = clamp(grid.start);
  const goal = endpoints ? clamp(grid.goal) : ([rows - 1, columns - 1] as const);
  const free = (r: number, c: number) => isAt(start, r, c) || isAt(goal, r, c);
  return {
    start,
    goal,
    walls: Array.from({ length: rows }, (_, r) =>
      Array.from({ length: columns }, (_, c) => !free(r, c) && grid.walls[r]?.[c] === true),
    ),
  };
}

export function GridTools({
  field,
  value,
  onChange,
}: {
  field: GridField;
  value: GridInput;
  onChange: (value: GridInput) => void;
}) {
  const tool = useGridTool((s) => s.tool);
  const fill = (wall: (r: number, c: number) => boolean) =>
    onChange({
      ...value,
      walls: value.walls.map((line, r) =>
        line.map((_, c) => !isAt(value.start, r, c) && !isAt(value.goal, r, c) && wall(r, c)),
      ),
    });
  const randomize = () => {
    const random = createRandom(Math.floor(Math.random() * 10_000));
    fill(() => random() < 0.25);
  };
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{field.label}</div>
      {field.endpoints && (
        <div role="group" aria-label="Grid tool" className="flex gap-1">
          {TOOLS.map(({ id, label, icon }) => (
            <IconButton
              key={id}
              icon={icon}
              label={label}
              active={tool === id}
              aria-pressed={tool === id}
              onClick={() => useGridTool.setState({ tool: id })}
              tooltip={{ side: "bottom" }}
            />
          ))}
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted">
        {tool === "wall" || !field.endpoints
          ? "Click a cell in the visualization to add or remove a wall."
          : `Click a free cell in the visualization to move the ${tool === "start" ? "start (S)" : "target (T)"}.`}
      </p>
      <SizeControls
        rows={value.walls.length}
        columns={value.walls[0]?.length ?? 1}
        maxRows={field.maxRows}
        maxColumns={field.maxColumns}
        onResize={(r, c) => onChange(resizeGrid(value, r, c, field.endpoints))}
      />
      <div className="flex flex-wrap gap-2">
        <Button icon={Dices} onClick={randomize}>
          Random obstacles
        </Button>
        <Button icon={Eraser} onClick={() => fill(() => false)}>
          Clear walls
        </Button>
      </div>
    </div>
  );
}
