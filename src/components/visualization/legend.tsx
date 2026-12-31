import type { VertexStatus } from "@/types/execution";

const VERTICES: { status: VertexStatus; label: string }[] = [
  { status: "unvisited", label: "Unvisited" },
  { status: "discovered", label: "Discovered" },
  { status: "current", label: "Current" },
  { status: "completed", label: "Completed" },
  { status: "unreachable", label: "Unreachable" },
];

const EDGES = [
  { color: "var(--edge-active)", label: "Active edge", dash: "5 3" },
  { color: "var(--edge-tree)", label: "Tree edge", dash: undefined },
];

export function Legend() {
  return (
    <ul
      aria-label="Graph legend"
      className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-muted"
    >
      {VERTICES.map(({ status, label }) => (
        <li key={status} className="flex items-center gap-1.5">
          <svg viewBox="-9 -9 18 18" className={`size-3.5 vertex-${status}`} aria-hidden="true">
            <circle
              r={6.5}
              fill="var(--v-fill)"
              stroke="var(--v-stroke)"
              strokeWidth={2}
              strokeDasharray={status === "unreachable" ? "3 2.5" : undefined}
            />
            {status === "discovered" && <circle r={2.5} fill="var(--v-stroke)" />}
            {status === "completed" && (
              <path
                d="M-2.8 0 -0.8 2.2 3 -2"
                fill="none"
                stroke="var(--v-text)"
                strokeWidth={1.8}
              />
            )}
          </svg>
          {label}
        </li>
      ))}
      {EDGES.map(({ color, label, dash }) => (
        <li key={label} className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 6" className="h-1.5 w-5" aria-hidden="true">
            <path d="M0 3h20" stroke={color} strokeWidth={3.5} strokeDasharray={dash} />
          </svg>
          {label}
        </li>
      ))}
    </ul>
  );
}
