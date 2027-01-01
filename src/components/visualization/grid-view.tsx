"use client";

import { useState } from "react";
import type { GridView as GridViewData } from "@/types/view";
import { cx } from "@/utils/format";

export interface GridMarks {
  readonly walls: readonly (readonly boolean[])[];
  readonly start?: readonly [number, number];
  readonly goal?: readonly [number, number];
}

interface GridViewProps {
  view: GridViewData;
  marks?: GridMarks;
  /** Makes the cells editable. Without it, choosing a cell explains its value. */
  onEdit?: (row: number, column: number) => void;
  editLabel?: string;
}

export function GridView({ view, marks, onEdit, editLabel }: GridViewProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const columns = view.cells[0]?.length ?? 1;
  const [row = -1, column = -1] = selected?.split(",").map(Number) ?? [];
  const note = view.cells[row]?.[column]?.note;
  const hasNotes = view.cells.some((r) => r.some((c) => c.note));
  const is = (at: readonly [number, number] | undefined, r: number, c: number) =>
    at?.[0] === r && at[1] === c;

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="max-w-full overflow-x-auto p-1" role="group" aria-label={view.title}>
        <div
          className="grid gap-0.5"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(${columns > 12 ? "1.9rem" : "2.5rem"}, 3.25rem))`,
          }}
        >
          {view.cells.map((cells, r) =>
            cells.map((cell, c) => {
              const key = `${r},${c}`;
              const isWall = marks?.walls[r]?.[c] === true;
              const end = is(marks?.start, r, c) ? "S" : is(marks?.goal, r, c) ? "T" : null;
              const state = isWall
                ? "wall"
                : [end === "S" && "start", end === "T" && "target", cell.text ?? "empty"]
                    .filter(Boolean)
                    .join(", ");
              return (
                <button
                  key={key}
                  type="button"
                  data-cell={key}
                  data-tone={cell.tone}
                  data-wall={isWall || undefined}
                  aria-label={`Row ${r}, column ${c}, ${state}${onEdit && editLabel ? `. ${editLabel}` : ""}`}
                  aria-pressed={onEdit ? isWall : selected === key}
                  disabled={!onEdit && !cell.note}
                  onClick={() => {
                    if (onEdit) onEdit(r, c);
                    setSelected(key);
                  }}
                  className={cx(
                    "cell relative flex h-8 items-center justify-center rounded font-mono text-xs tabular-nums disabled:cursor-default",
                    isWall ? "tone-idle bg-muted!" : `tone-${cell.tone}`,
                    selected === key && "outline-2 outline-secondary",
                  )}
                >
                  {end && (
                    <span className="absolute top-0 left-0.5 text-[0.65rem] font-bold">{end}</span>
                  )}
                  {!isWall && cell.text}
                </button>
              );
            }),
          )}
        </div>
      </div>
      {hasNotes && (
        <p role="status" className="min-h-5 text-sm text-muted">
          {note ? (
            <span className="font-mono text-fg">{note}</span>
          ) : (
            "Select a computed cell to see where its value comes from."
          )}
        </p>
      )}
    </div>
  );
}
