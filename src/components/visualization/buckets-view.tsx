import type { BucketsView as BucketsViewData } from "@/types/view";

export function BucketsView({ view }: { view: BucketsViewData }) {
  if (view.buckets.length === 0) return <p className="text-sm text-muted">None yet</p>;
  return (
    <div
      className="max-w-full overflow-x-auto p-1"
      tabIndex={0}
      role="group"
      aria-label={view.title}
    >
      <ul
        className={
          view.slot === "stage"
            ? "grid gap-x-10 gap-y-1.5 sm:grid-flow-col sm:[grid-template-rows:repeat(var(--rows),auto)]"
            : "grid gap-1.5"
        }
        style={{ "--rows": Math.min(12, view.buckets.length) } as React.CSSProperties}
      >
        {view.buckets.map((bucket) => (
          <li key={bucket.label} className="flex items-center gap-2">
            <span
              className={`cell tone-${bucket.tone ?? "idle"} flex h-7 min-w-8 items-center justify-center rounded px-1.5 font-mono text-xs font-medium whitespace-nowrap`}
            >
              {bucket.label}
            </span>
            {bucket.items.length === 0 && <span className="text-xs text-muted">empty</span>}
            {bucket.items.map((item, i) => (
              <span key={i} className="flex items-center gap-2">
                <span aria-hidden="true" className="h-px w-3 bg-muted" />
                <span
                  data-tone={item.tone}
                  className={`cell tone-${item.tone ?? "idle"} rounded px-2 py-0.5 font-mono text-[0.8rem] whitespace-nowrap`}
                >
                  {item.label}
                </span>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
