import type { LinkedView as LinkedViewData } from "@/types/view";

const WIDTH = 56;
const GAP = 40;
const Y = 90;
const HALF = 19;

/** Nodes keep their place while pointers are rewired, so every pointer change is visible. */
export function LinkedView({ view }: { view: LinkedViewData }) {
  const position = new Map(view.nodes.map((n, i) => [n.id, i]));
  const left = (i: number) => 16 + i * (WIDTH + GAP);
  const width = Math.max(200, left(view.nodes.length) + 24);
  const named = new Map<string, string[]>();
  for (const { name, node } of view.pointers)
    if (node) named.set(node, [...(named.get(node) ?? []), name]);
  const empty = view.pointers.filter((p) => p.node === null).map((p) => p.name);

  return (
    <div className="max-w-full overflow-x-auto" tabIndex={0} role="group" aria-label={view.title}>
      <svg
        viewBox={`0 0 ${width} 170`}
        style={{ width: Math.min(width * 1.2, 1200), minWidth: width * 0.7 }}
        className="mx-auto block"
        role="img"
        aria-label={`Linked list nodes: ${view.nodes.map((n) => n.label).join(", ") || "none"}`}
      >
        <defs>
          <marker
            id="linked-arrow"
            viewBox="0 0 8 8"
            refX={7}
            refY={4}
            markerWidth={7}
            markerHeight={7}
            orient="auto-start-reverse"
          >
            <path d="M0 0 8 4 0 8Z" fill="var(--muted)" />
          </marker>
        </defs>
        {view.nodes.map((node, i) => {
          const x = left(i) + WIDTH;
          const j = node.next === null ? null : position.get(node.next);
          if (j === null || j === undefined) {
            return (
              <text
                key={node.id}
                x={x + 8}
                y={Y}
                dominantBaseline="central"
                className="fill-muted font-mono text-[14px]"
              >
                ∅
              </text>
            );
          }
          const path =
            j === i + 1
              ? `M${x} ${Y}H${left(j) - 2}`
              : j > i
                ? `M${x - 10} ${Y - HALF}C${x} ${Y - 58} ${left(j)} ${Y - 58} ${left(j) + 12} ${Y - HALF - 2}`
                : `M${left(i) + 12} ${Y + HALF}C${left(i)} ${Y + 52} ${left(j) + WIDTH} ${Y + 52} ${left(j) + WIDTH - 12} ${Y + HALF + 2}`;
          return (
            <path
              key={node.id}
              d={path}
              fill="none"
              stroke="var(--muted)"
              strokeWidth={1.75}
              markerEnd="url(#linked-arrow)"
            />
          );
        })}
        {view.nodes.map((node, i) => {
          const j = node.previous ? position.get(node.previous) : undefined;
          if (j === undefined) return null;
          // Back pointers run below the line of next pointers.
          const end = left(j) + WIDTH + 2;
          const path =
            j === i - 1
              ? `M${left(i)} ${Y + 11}H${end}`
              : `M${left(i) + 12} ${Y + HALF}C${left(i)} ${Y + 48} ${end} ${Y + 48} ${end - 14} ${Y + HALF + 2}`;
          return (
            <path
              key={`previous-${node.id}`}
              d={path}
              fill="none"
              stroke="var(--secondary)"
              strokeWidth={1.75}
              strokeDasharray="4 3"
              markerEnd="url(#linked-arrow)"
            />
          );
        })}
        {view.nodes.map((node, i) => (
          <g key={node.id} data-tone={node.tone} className={`vertex tone-${node.tone}`}>
            <rect
              x={left(i)}
              y={Y - HALF}
              width={WIDTH}
              height={HALF * 2}
              rx={8}
              fill="var(--t-fill)"
              stroke="var(--t-stroke)"
              strokeWidth={node.tone === "idle" ? 1.75 : 3}
              strokeDasharray={node.tone === "off" || node.tone === "bad" ? "5 4" : undefined}
            />
            <text
              x={left(i) + WIDTH / 2}
              y={Y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--t-text)"
              className="font-mono text-[15px] font-medium"
            >
              {node.label}
            </text>
            {named.has(node.id) && (
              <text
                x={left(i) + WIDTH / 2}
                y={Y + 62}
                textAnchor="middle"
                className="fill-highlight text-[13px] font-semibold"
              >
                ▲ {named.get(node.id)?.join(", ")}
              </text>
            )}
          </g>
        ))}
        {empty.length > 0 && (
          <text x={16} y={20} className="fill-muted text-[13px]">
            {empty.join(", ")} → ∅
          </text>
        )}
      </svg>
    </div>
  );
}
