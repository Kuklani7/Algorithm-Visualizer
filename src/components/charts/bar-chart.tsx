"use client";

import { useRef, type ReactNode } from "react";
import { colorOf, type SeriesStyle } from "./chart";
import { ChartFrame, useHidden } from "./chart-frame";

export interface Bar extends SeriesStyle {
  readonly value: number | null;
  /** Shown instead of a bar when there is no value. */
  readonly missing?: string;
}

const ROW = 34;

/** Horizontal bars with their values written next to them. */
export function BarChart({
  title,
  description,
  bars,
  format,
  valueLabel,
  controls,
  mark,
}: {
  title: string;
  description?: ReactNode;
  bars: readonly Bar[];
  format: (value: number) => string;
  valueLabel: string;
  controls?: ReactNode;
  /** A reference line, e.g. at 1 for speedups. */
  mark?: { readonly at: number; readonly label: string };
}) {
  const svg = useRef<SVGSVGElement>(null);
  const { hidden, toggle } = useHidden();
  const shown = bars.filter((b) => !hidden.has(b.id));
  const top = Math.max(mark?.at ?? 0, ...shown.map((b) => b.value ?? 0)) || 1;
  const width = 640;
  const left = 190;
  const scale = (v: number) => (v / top) * (width - left - 90);
  const height = shown.length * ROW + 26;
  return (
    <ChartFrame
      svg={svg}
      title={title}
      description={description}
      series={bars}
      hidden={hidden}
      onToggle={toggle}
      controls={controls}
      table={{
        head: ["Algorithm", valueLabel],
        rows: bars.map((b) => [b.label, b.value === null ? (b.missing ?? "–") : format(b.value)]),
      }}
    >
      <div className="overflow-x-auto">
        <svg
          ref={svg}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title}. ${shown.map((b) => `${b.label}: ${b.value === null ? (b.missing ?? "no value") : format(b.value)}`).join(". ")}`}
          className="mx-auto block w-full max-w-3xl min-w-md"
        >
          {shown.map((b, i) => {
            const y = i * ROW + 6;
            const length = b.value === null ? 0 : Math.max(2, scale(b.value));
            return (
              <g key={b.id}>
                <title>{`${b.label}: ${b.value === null ? (b.missing ?? "–") : format(b.value)}`}</title>
                <text x={left - 10} y={y + 15} textAnchor="end" className="fill-fg text-[12px]">
                  {b.label}
                </text>
                {b.value !== null && (
                  <path
                    d={`M${left},${y}h${Math.max(0, length - 4)}q4,0 4,4v14q0,4 -4,4h-${Math.max(0, length - 4)}z`}
                    style={{ fill: colorOf(b.slot) }}
                  />
                )}
                <text
                  x={left + length + 8}
                  y={y + 15}
                  className={
                    b.value === null
                      ? "fill-muted text-[12px]"
                      : "fill-fg text-[12px] font-semibold"
                  }
                >
                  {b.value === null ? b.missing : format(b.value)}
                </text>
              </g>
            );
          })}
          {mark && (
            <g>
              <line
                x1={left + scale(mark.at)}
                x2={left + scale(mark.at)}
                y1={0}
                y2={height - 20}
                className="stroke-fg"
                strokeDasharray="3 3"
              />
              <text
                x={left + scale(mark.at)}
                y={height - 6}
                textAnchor="middle"
                className="fill-muted text-[11px]"
              >
                {mark.label}
              </text>
            </g>
          )}
        </svg>
      </div>
    </ChartFrame>
  );
}
