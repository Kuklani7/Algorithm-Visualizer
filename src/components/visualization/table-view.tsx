"use client";

import { useState } from "react";
import type { TableView as TableViewData } from "@/types/view";
import { cx } from "@/utils/format";

/** Cells with a note are buttons: choosing one explains how its value was obtained. */
export function TableView({ view }: { view: TableViewData }) {
  const [selected, setSelected] = useState<string | null>(null);
  const notes = new Map<string, string>();
  view.rows.forEach((row, r) =>
    row.cells.forEach((cell, c) => cell.note && notes.set(`${r},${c}`, cell.note)),
  );
  const endsBlock = (i: number) => view.blocks !== undefined && (i + 1) % view.blocks === 0;
  const note = selected ? notes.get(selected) : undefined;

  return (
    <div className="flex max-h-full max-w-full min-w-0 flex-col gap-2">
      <div
        className="relative min-h-0 overflow-auto rounded-lg border"
        tabIndex={0}
        role="region"
        aria-label={view.title}
      >
        <table className="border-separate border-spacing-0 font-mono text-[0.8rem] tabular-nums">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky top-0 left-0 z-20 border-r border-b bg-raised px-2 py-1 text-left font-medium text-muted"
              >
                {view.corner || <span className="sr-only">Row</span>}
              </th>
              {view.columns.map((column, c) => (
                <th
                  key={c}
                  scope="col"
                  className="sticky top-0 z-10 border-b bg-raised px-2 py-1 font-medium whitespace-nowrap"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row, r) => (
              <tr key={r}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r bg-raised px-2 py-1 text-left font-medium whitespace-nowrap"
                >
                  {row.label}
                </th>
                {row.cells.map((cell, c) => {
                  const key = `${r},${c}`;
                  const tone = cell.tone ?? "idle";
                  const box = cx(
                    "cell flex h-8 min-w-9 items-center justify-center rounded px-1.5",
                    cell.value === null ? "tone-idle empty-cell" : `tone-${tone}`,
                    selected === key && "outline-2 outline-offset-1 outline-secondary",
                  );
                  const content =
                    cell.value === null ? (
                      <span className="sr-only">not computed</span>
                    ) : (
                      cell.value.replace(/^-/, "−")
                    );
                  return (
                    <td
                      key={c}
                      className={cx(
                        "p-0.5",
                        endsBlock(c) && "border-r-2 border-muted",
                        endsBlock(r) && "border-b-2 border-b-muted",
                      )}
                      data-tone={cell.tone}
                    >
                      {cell.note && cell.value !== null ? (
                        <button
                          type="button"
                          aria-pressed={selected === key}
                          title="Show how this value was obtained"
                          onClick={() => setSelected(selected === key ? null : key)}
                          className={cx(box, "w-full hover:brightness-110")}
                        >
                          {content}
                        </button>
                      ) : (
                        <div className={box}>{content}</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notes.size > 0 && (
        <p role="status" className="min-h-5 shrink-0 text-sm text-muted">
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
