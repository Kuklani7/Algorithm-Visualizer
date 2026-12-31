import type { SVGProps } from "react";
import type { VertexStatus } from "@/types/execution";
import type { Vertex } from "@/types/graph";
import { VERTEX_RADIUS as R } from "./geometry";

interface VertexShapeProps extends SVGProps<SVGGElement> {
  vertex: Vertex;
  status: VertexStatus;
  annotation?: string;
  isStart: boolean;
  isSelected: boolean;
}

export function VertexShape({
  vertex,
  status,
  annotation,
  isStart,
  isSelected,
  ...groupProps
}: VertexShapeProps) {
  const details = [isStart && "start", status, annotation].filter(Boolean).join(", ");
  return (
    <g
      {...groupProps}
      data-vertex={vertex.id}
      data-status={status}
      aria-label={`Vertex ${vertex.label}, ${details}`}
      transform={`translate(${vertex.x} ${vertex.y})`}
      className={`vertex vertex-${status} ${groupProps.className ?? ""}`}
    >
      <circle r={R + 7} fill="none" strokeWidth={2.5} className="focus-ring stroke-secondary" />
      {isSelected && (
        <circle r={R + 6} fill="none" strokeWidth={2} strokeDasharray="4 4" className="stroke-fg" />
      )}
      {status === "current" && (
        <circle
          r={R + 6}
          fill="none"
          stroke="var(--v-stroke)"
          strokeWidth={3}
          className="current-ring"
        />
      )}
      <circle
        r={R}
        fill="var(--v-fill)"
        stroke="var(--v-stroke)"
        strokeWidth={2.5}
        strokeDasharray={status === "unreachable" ? "5 5" : undefined}
        opacity={status === "unreachable" ? 0.6 : 1}
      />
      {status === "discovered" && (
        <circle r={R - 5} fill="none" stroke="var(--v-stroke)" strokeWidth={1.25} opacity={0.75} />
      )}
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--v-text)"
        className="text-[16px] font-semibold select-none"
      >
        {vertex.label}
      </text>
      {status === "completed" && (
        <g transform={`translate(${R * 0.75} ${-R * 0.75})`}>
          <circle r={7.5} fill="var(--v-stroke)" />
          <path
            d="M-3.2 0.2 -0.9 2.6 3.4 -2.2"
            fill="none"
            stroke="var(--bg)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      {isStart && (
        <text
          y={-R - 13}
          textAnchor="middle"
          className="graph-halo fill-fg text-[11px] font-semibold select-none"
        >
          Start
        </text>
      )}
      {annotation && (
        <text
          y={R + 22}
          textAnchor="middle"
          className="graph-halo fill-muted font-mono text-[12px] font-medium select-none"
        >
          {annotation}
        </text>
      )}
    </g>
  );
}
