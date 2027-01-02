"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { ArrayView as ArrayViewData } from "@/types/view";
import { cx } from "@/utils/format";

const BAR_AREA = 150;
type Range = NonNullable<ArrayViewData["ranges"]>[number];

/** Overlapping ranges go to separate rows. */
function stackRanges(ranges: readonly Range[]): Range[][] {
  const rows: Range[][] = [];
  for (const range of ranges) {
    const row = rows.find((r) =>
      r.every((other) => other.to < range.from || other.from > range.to),
    );
    if (row) row.push(range);
    else rows.push([range]);
  }
  return rows;
}

export function ArrayView({ view }: { view: ArrayViewData }) {
  const [style, setStyle] = useState<"bars" | "cells">("bars");
  const { cells, pointers = [], ranges = [], firstIndex = 0 } = view;
  const showBars = view.bars === true && style === "bars";
  const numbers = cells.map((c) => (typeof c?.value === "number" ? c.value : 0));
  const top = Math.max(0, ...numbers);
  const bottom = Math.min(0, ...numbers);
  const scale = BAR_AREA / Math.max(1, top - bottom);
  // A bound can point just past the last cell, which needs a column of its own.
  const columns = Math.max(1, cells.length, ...pointers.map((p) => p.index - firstIndex + 1));
  const names = Array.from({ length: columns }, (_, i) =>
    pointers.filter((p) => p.index === i + firstIndex).map((p) => p.name),
  );

  return (
    <div className="flex max-w-full flex-col items-center gap-3">
      {view.bars && (
        <SegmentedControl
          label="Array style"
          value={style}
          options={[
            { value: "bars", label: "Bars" },
            { value: "cells", label: "Cells" },
          ]}
          onChange={setStyle}
        />
      )}
      <div
        className="relative max-w-full overflow-x-auto p-1.5"
        tabIndex={0}
        role="group"
        aria-label={view.title}
      >
        <div
          className="grid gap-x-1"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(2.1rem, 3.4rem))` }}
        >
          {showBars &&
            cells.map((cell, i) => {
              const value = numbers[i] ?? 0;
              return (
                <div
                  key={i}
                  className="relative"
                  style={{ height: BAR_AREA + 4, gridRow: 1 }}
                  aria-hidden="true"
                >
                  {cell && (
                    <div
                      className={`cell tone-${cell.tone} absolute inset-x-0 rounded-sm`}
                      style={{
                        background: "var(--t-fill)",
                        borderColor: "var(--t-stroke)",
                        height: Math.max(4, Math.abs(value) * scale),
                        bottom: (Math.min(value, 0) - bottom) * scale,
                      }}
                    />
                  )}
                </div>
              );
            })}
          {cells.map((cell, i) => (
            <div
              key={i}
              style={{ gridRow: 2 }}
              data-tone={cell?.tone}
              className={cx(
                "cell flex h-10 items-center justify-center rounded-md font-mono text-sm font-medium tabular-nums",
                cell ? `tone-${cell.tone}` : "tone-idle empty-cell",
                showBars && "mt-1.5",
              )}
            >
              {cell ? String(cell.value).replace("-", "−") : <span className="sr-only">empty</span>}
            </div>
          ))}
          {cells.map((_, i) => (
            <div
              key={i}
              style={{ gridRow: 3 }}
              className="pt-1 text-center font-mono text-[0.7rem] text-muted"
            >
              {i + firstIndex}
            </div>
          ))}
          {names.map((list, i) => (
            <div
              key={i}
              style={{ gridRow: 4 }}
              className="min-h-5 text-center text-xs leading-tight font-semibold text-highlight"
            >
              {list.length > 0 && (
                <>
                  <span aria-hidden="true">▲</span>
                  {list.map((name) => (
                    <div key={name}>{name}</div>
                  ))}
                </>
              )}
            </div>
          ))}
          {stackRanges(ranges).map((row, r) =>
            row.map((range) => (
              <div
                key={`${r}-${range.label}-${range.from}`}
                style={{
                  gridRow: 5 + r,
                  gridColumn: `${range.from - firstIndex + 1} / ${range.to - firstIndex + 2}`,
                }}
                className="mt-1.5 rounded-b-md border border-t-0 border-muted/60 px-1 pb-0.5 text-center text-xs text-muted"
              >
                {range.label}
              </div>
            )),
          )}
        </div>
      </div>
    </div>
  );
}
