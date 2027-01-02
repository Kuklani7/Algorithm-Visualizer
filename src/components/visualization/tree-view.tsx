import type { TreeView as TreeViewData } from "@/types/view";
import { layoutTree, NODE_HEIGHT } from "@/utils/tree-layout";

export function TreeView({ view }: { view: TreeViewData }) {
  if (view.nodes.length === 0) return <p className="text-sm text-muted">Empty</p>;
  const { placed, width, height } = layoutTree(view.nodes, view.roots);
  const nodes = [...placed.values()];
  const describe = `${view.title} with ${nodes.length} ${nodes.length === 1 ? "node" : "nodes"}`;

  return (
    <div className="max-w-full overflow-x-auto" tabIndex={0} role="group" aria-label={describe}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        // Large trees shrink to fit, but never below a readable size.
        style={{
          width: Math.min(width * 1.25, 1100),
          minWidth: width * 0.62,
          maxHeight: height * 1.25,
        }}
        className="mx-auto block"
        role="img"
        aria-label={`${describe}: ${nodes.map(({ node }) => node.label).join(", ")}`}
      >
        {nodes.map(({ node, x, y, parent }) => {
          const up = parent === null ? null : placed.get(parent);
          if (!up) return null;
          const [top, bottom] = [up.y + NODE_HEIGHT / 2, y - NODE_HEIGHT / 2];
          return (
            <g key={node.id}>
              <path
                d={`M${up.x} ${top}L${x} ${bottom}`}
                stroke="var(--edge-inactive)"
                strokeWidth={1.75}
              />
              {view.pointsUp && (
                <circle cx={up.x} cy={top + 3} r={3.5} fill="var(--edge-inactive)" />
              )}
              {node.edge && (
                <text
                  x={(up.x + x) / 2}
                  y={(top + bottom) / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="graph-halo fill-fg font-mono text-[13px] font-medium"
                >
                  {node.edge}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map(({ node, x, y, width: w }) => (
          <g
            key={node.id}
            data-tone={node.tone}
            className={`vertex tree-node tone-${node.tone}`}
            style={{ transform: `translate(${x}px, ${y}px)` }}
          >
            {node.tone === "current" && (
              <rect
                x={-w / 2 - 4}
                y={-NODE_HEIGHT / 2 - 4}
                width={w + 8}
                height={NODE_HEIGHT + 8}
                rx={19}
                fill="none"
                stroke="var(--t-stroke)"
                strokeWidth={2}
              />
            )}
            <rect
              x={-w / 2}
              y={-NODE_HEIGHT / 2}
              width={w}
              height={NODE_HEIGHT}
              rx={NODE_HEIGHT / 2}
              fill="var(--t-fill)"
              stroke="var(--t-stroke)"
              strokeWidth={node.tone === "compare" || node.tone === "path" ? 3 : 1.75}
              strokeDasharray={node.tone === "off" || node.tone === "bad" ? "5 4" : undefined}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--t-text)"
              className="font-mono text-[13px] font-medium"
            >
              {node.label}
            </text>
            {node.note && (
              <text
                y={NODE_HEIGHT / 2 + 10}
                textAnchor="middle"
                dominantBaseline="central"
                className="graph-halo fill-muted font-mono text-[10.5px]"
              >
                {node.note}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
