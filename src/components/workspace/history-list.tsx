"use client";

import { useEffect, useRef, useState } from "react";
import { useWorkspaceStore } from "@/store/workspace-store";
import { cx } from "@/utils/format";

const ROW = 30;
const VISIBLE = 8;

/** Every operation so far and to come. Only the rows in view are rendered. */
export function HistoryList() {
  const summaries = useWorkspaceStore((s) => s.history.summaries);
  const index = useWorkspaceStore((s) => s.playback.index);
  const seek = useWorkspaceStore((s) => s.seek);
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);

  // Keep the current row in view without scrolling the page.
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const row = index * ROW;
    if (row < box.scrollTop || row + ROW > box.scrollTop + VISIBLE * ROW) {
      box.scrollTop = Math.max(0, row - (VISIBLE / 2) * ROW);
    }
  }, [index, summaries]);

  if (summaries.length === 0) return <p className="text-sm text-muted">There are no steps yet.</p>;
  const first = Math.max(0, Math.floor(top / ROW) - 4);
  return (
    <div
      ref={ref}
      onScroll={(event) => setTop(event.currentTarget.scrollTop)}
      className="relative -mx-2 overflow-y-auto"
      style={{ height: Math.min(VISIBLE, summaries.length) * ROW }}
    >
      <ol style={{ height: summaries.length * ROW }}>
        {summaries.slice(first, first + VISIBLE + 9).map((summary, i) => {
          const at = first + i;
          return (
            <li key={at} className="absolute inset-x-0" style={{ top: at * ROW }}>
              <button
                type="button"
                onClick={() => seek(at)}
                title={summary.text}
                aria-current={at === index ? "step" : undefined}
                style={{ height: ROW }}
                className={cx(
                  "flex w-full items-center gap-2 rounded px-2 text-left text-xs",
                  at === index
                    ? "bg-highlight/15 font-semibold"
                    : "text-muted hover:bg-raised hover:text-fg",
                )}
              >
                <span className="w-7 shrink-0 text-right font-mono tabular-nums opacity-80">
                  {at + 1}
                </span>
                <span className="shrink-0">{summary.op}</span>
                <span className="truncate font-normal opacity-80">{summary.text}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
