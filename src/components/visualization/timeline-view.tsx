import type { TimelineView as TimelineViewData } from "@/types/view";

/** Bars on a shared time axis. */
export function TimelineView({ view }: { view: TimelineViewData }) {
  const end = Math.max(1, view.end);
  const gap = [1, 2, 5, 10, 20, 50, 100].find((size) => end / size <= 14) ?? 200;
  const ticks = Array.from({ length: Math.floor(end / gap) + 1 }, (_, i) => i * gap);
  const at = (time: number) => `${(time / end) * 100}%`;

  return (
    <div
      className="w-full max-w-4xl overflow-x-auto"
      tabIndex={0}
      role="group"
      aria-label={view.title}
    >
      <div className="grid min-w-md grid-cols-[auto_1fr] gap-x-3 pr-6 text-sm">
        {view.rows.map((row, r) => (
          <div key={r} className="contents">
            <div className="flex h-9 items-center justify-end font-mono text-xs text-muted">
              {row.label}
            </div>
            <div className="relative h-9 border-b border-line/60">
              {ticks.map((t) => (
                <div
                  key={t}
                  aria-hidden="true"
                  className="absolute inset-y-0 w-px bg-line/60"
                  style={{ left: at(t) }}
                />
              ))}
              {row.bars.map((bar) => (
                <div
                  key={bar.id}
                  data-tone={bar.tone}
                  title={`${bar.label}: ${bar.start} to ${bar.end}`}
                  className={`cell tone-${bar.tone} absolute inset-y-1 flex items-center justify-center overflow-hidden rounded px-1 font-mono text-xs whitespace-nowrap`}
                  style={{ left: at(bar.start), width: `calc(${at(bar.end - bar.start)} - 2px)` }}
                >
                  {bar.label}
                </div>
              ))}
              {view.marks?.map((mark) => (
                <div
                  key={mark.label}
                  aria-hidden="true"
                  className="absolute inset-y-0 z-10 w-0.5 bg-highlight"
                  style={{ left: at(mark.at) }}
                />
              ))}
            </div>
          </div>
        ))}
        <div />
        <div className="relative h-5 font-mono text-xs text-muted">
          {ticks.map((t) => (
            <span key={t} className="absolute top-1 -translate-x-1/2" style={{ left: at(t) }}>
              {t}
            </span>
          ))}
        </div>
        <div />
        {view.marks && view.marks.length > 0 && (
          <div className="relative h-5 text-xs font-semibold text-highlight">
            {view.marks.map((mark) => (
              <span
                key={mark.label}
                className="absolute top-1 -translate-x-1/2 whitespace-nowrap"
                style={{ left: at(mark.at) }}
              >
                {mark.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
