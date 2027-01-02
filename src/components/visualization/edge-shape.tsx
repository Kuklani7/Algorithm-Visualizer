import type { SVGProps } from "react";
import type { Edge, Point } from "@/types/graph";
import type { Tone } from "@/types/view";
import type { EdgeGeometry } from "@/utils/graph-geometry";
import { TONE_NAMES } from "./tones";

const THIN: readonly Tone[] = ["idle", "off"];

interface EdgeShapeProps extends SVGProps<SVGGElement> {
  edge: Edge;
  name: string;
  geometry: EdgeGeometry;
  tone: Tone;
  isSelected: boolean;
}

export function EdgeShape({
  edge,
  name,
  geometry,
  tone,
  isSelected,
  ...groupProps
}: EdgeShapeProps) {
  return (
    <g
      role="img"
      {...groupProps}
      data-edge={edge.id}
      data-tone={tone}
      aria-label={`Edge ${name}, ${TONE_NAMES[tone]}`}
      className={`edge tone-${tone} ${groupProps.className ?? ""}`}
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
        stroke="var(--t-stroke)"
        strokeWidth={THIN.includes(tone) ? 2 : 4}
        strokeLinecap="round"
        className="edge-line"
      />
      {geometry.arrow && <polygon points={geometry.arrow} fill="var(--t-stroke)" />}
      {/* Wide invisible stroke: a 2px line is too small a pointer target. */}
      <path d={geometry.path} fill="none" stroke="transparent" strokeWidth={20} />
    </g>
  );
}

/** Drawn after all edges so that no line crosses a number. */
export function WeightLabel({
  at,
  label,
  tone,
}: {
  at: Point;
  label: number | string;
  tone: Tone;
}) {
  const text = String(label).replace("-", "−");
  const width = text.length * 8 + 10;
  return (
    <g
      transform={`translate(${at.x} ${at.y})`}
      pointerEvents="none"
      className={`edge tone-${tone}`}
    >
      <rect
        x={-width / 2}
        y={-10}
        width={width}
        height={20}
        rx={6}
        fill="var(--bg)"
        stroke="var(--t-stroke)"
        strokeWidth={1.25}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-fg font-mono text-[13px] font-medium select-none"
      >
        {text}
      </text>
    </g>
  );
}
