import type { SVGProps } from "react";
import type { Vertex } from "@/types/graph";
import type { Tone } from "@/types/view";
import { VERTEX_RADIUS as R } from "@/utils/graph-geometry";
import { TONE_NAMES } from "./tones";

interface VertexShapeProps extends SVGProps<SVGGElement> {
  vertex: Vertex;
  tone: Tone;
  note?: string;
  /** "Start", "Target" or both. */
  endpoint?: string;
  isSelected: boolean;
}

export function VertexShape({
  vertex,
  tone,
  note,
  endpoint,
  isSelected,
  ...groupProps
}: VertexShapeProps) {
  const details = [endpoint?.toLowerCase(), TONE_NAMES[tone], note].filter(Boolean).join(", ");
  return (
    <g
      role="img"
      {...groupProps}
      data-vertex={vertex.id}
      data-tone={tone}
      aria-label={`Vertex ${vertex.label}, ${details}`}
      transform={`translate(${vertex.x} ${vertex.y})`}
      className={`vertex tone-${tone} ${groupProps.className ?? ""}`}
    >
      <circle r={R + 7} fill="none" strokeWidth={2.5} className="focus-ring stroke-secondary" />
      {isSelected && (
        <circle r={R + 6} fill="none" strokeWidth={2} strokeDasharray="4 4" className="stroke-fg" />
      )}
      {tone === "current" && (
        <circle
          r={R + 6}
          fill="none"
          stroke="var(--t-stroke)"
          strokeWidth={3}
          className="current-ring"
        />
      )}
      {tone === "path" && <circle r={R + 5} fill="none" stroke="var(--t-fill)" strokeWidth={3} />}
      {tone === "off" && <circle r={R} fill="var(--bg)" />}
      <circle
        r={R}
        fill="var(--t-fill)"
        stroke="var(--t-stroke)"
        strokeWidth={2.5}
        strokeDasharray={tone === "off" ? "5 5" : undefined}
        opacity={tone === "off" ? 0.7 : 1}
      />
      {tone === "frontier" && (
        <circle r={R - 5} fill="none" stroke="var(--t-stroke)" strokeWidth={1.25} opacity={0.75} />
      )}
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--t-text)"
        className="text-[16px] font-semibold select-none"
      >
        {vertex.label}
      </text>
      {(tone === "done" || tone === "bad") && (
        <g transform={`translate(${R * 0.75} ${-R * 0.75})`}>
          <circle r={7.5} fill="var(--t-stroke)" />
          <path
            d={
              tone === "done"
                ? "M-3.2 0.2 -0.9 2.6 3.4 -2.2"
                : "M-2.6 -2.6 2.6 2.6M2.6 -2.6-2.6 2.6"
            }
            fill="none"
            stroke="var(--bg)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      {endpoint && (
        <text
          y={-R - 13}
          textAnchor="middle"
          className="graph-halo fill-fg text-[11px] font-semibold select-none"
        >
          {endpoint}
        </text>
      )}
      {note && (
        <text
          y={R + 17}
          textAnchor="middle"
          className="vertex-note graph-halo fill-muted font-mono text-[12px] font-medium select-none"
        >
          {note}
        </text>
      )}
    </g>
  );
}
