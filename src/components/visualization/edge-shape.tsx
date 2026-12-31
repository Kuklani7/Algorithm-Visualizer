import type { SVGProps } from "react";
import type { EdgeStatus } from "@/types/execution";
import type { Edge } from "@/types/graph";
import type { EdgeGeometry } from "./geometry";

const WIDTH: Record<EdgeStatus, number> = { inactive: 2, active: 4, tree: 4 };

interface EdgeShapeProps extends SVGProps<SVGGElement> {
  edge: Edge;
  geometry: EdgeGeometry;
  status: EdgeStatus;
  directed: boolean;
  isSelected: boolean;
}

export function EdgeShape({
  edge,
  geometry,
  status,
  directed,
  isSelected,
  ...groupProps
}: EdgeShapeProps) {
  return (
    <g
      {...groupProps}
      data-edge={edge.id}
      data-status={status}
      aria-label={`Edge ${edge.source} ${directed ? "to" : "–"} ${edge.target}, ${status}`}
      className={`edge edge-${status} ${groupProps.className ?? ""}`}
    >
      <path
        d={geometry.path}
        fill="none"
        strokeWidth={12}
        strokeLinecap="round"
        className="focus-ring stroke-secondary"
      />
      {isSelected && (
        <path
          d={geometry.path}
          fill="none"
          strokeWidth={11}
          strokeLinecap="round"
          className="stroke-fg/25"
        />
      )}
      <path
        d={geometry.path}
        fill="none"
        stroke="var(--e-stroke)"
        strokeWidth={WIDTH[status]}
        strokeLinecap="round"
        className="edge-line"
      />
      {geometry.arrow && <polygon points={geometry.arrow} fill="var(--e-stroke)" />}
      {/* Wide invisible stroke: a 2px line is too small a pointer target. */}
      <path d={geometry.path} fill="none" stroke="transparent" strokeWidth={20} />
    </g>
  );
}
