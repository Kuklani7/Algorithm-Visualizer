"use client";

import { useRef, type ReactNode } from "react";
import type { Statistics } from "@/benchmark/statistics";
import { colorOf, createScale, formatTime, ticksOf, type SeriesStyle } from "./chart";
import { ChartFrame, useHidden } from "./chart-frame";

export interface Distribution extends SeriesStyle {
  readonly samples: readonly number[];
  readonly statistics: Statistics;
}

const ROW = 46;
const WIDTH = 640;
const LEFT = 190;

/** Every single trial as a dot, over a box from the 25th to the 75th percentile. */
export function DistributionChart({
  title,
  description,
  items,
  controls,
}: {
  title: string;
  description?: ReactNode;
  items: readonly Distribution[];
  controls?: ReactNode;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const { hidden, toggle } = useHidden();
  const shown = items.filter((i) => !hidden.has(i.id));
  const all = shown.flatMap((i) => i.samples);
  const x = createScale(
    "linear",
    [Math.min(...all, Infinity) === Infinity ? 0 : Math.min(...all), Math.max(...all, 0)],
    [LEFT + 8, WIDTH - 16],
    true,
  );
  const height = shown.length * ROW + 30;
  return (
    <ChartFrame
      svg={svg}
      title={title}
      description={description}
      series={items}
      hidden={hidden}
      onToggle={toggle}
      controls={controls}
      table={{
        head: ["Algorithm", "Trials in the order they were taken"],
        rows: items.map((i) => [i.label, i.samples.map(formatTime).join(", ")]),
      }}
    >
      <div className="overflow-x-auto">
        <svg
          ref={svg}
          viewBox={`0 0 ${WIDTH} ${height}`}
          role="img"
          aria-label={`${title}. ${shown.map((i) => `${i.label}: median ${formatTime(i.statistics.median)}, from ${formatTime(i.statistics.min)} to ${formatTime(i.statistics.max)}`).join(". ")}`}
          className="mx-auto block w-full max-w-3xl min-w-md"
        >
          {ticksOf(x, "linear", 5).map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} x2={x(tick)} y1={0} y2={height - 24} className="stroke-line" />
              <text
                x={x(tick)}
                y={height - 8}
                textAnchor="middle"
                className="fill-muted text-[11px]"
              >
                {formatTime(tick)}
              </text>
            </g>
          ))}
          {shown.map((item, i) => {
            const middle = i * ROW + ROW / 2;
            const { p25, p75, median } = item.statistics;
            return (
              <g key={item.id}>
                <text x={LEFT - 10} y={middle + 4} textAnchor="end" className="fill-fg text-[12px]">
                  {item.label}
                </text>
                <rect
                  x={x(p25)}
                  y={middle - 14}
                  width={Math.max(2, x(p75) - x(p25))}
                  height={28}
                  rx={4}
                  style={{ fill: colorOf(item.slot), opacity: 0.2 }}
                />
                {item.samples.map((sample, k) => (
                  <circle
                    key={k}
                    cx={x(sample)}
                    // A fixed pattern keeps equal times apart without any randomness.
                    cy={middle + ((k % 5) - 2) * 4.5}
                    r={3.5}
                    className="stroke-surface"
                    style={{ fill: colorOf(item.slot), strokeWidth: 1 }}
                  >
                    <title>{`${item.label}, trial ${k + 1}: ${formatTime(sample)}`}</title>
                  </circle>
                ))}
                <line
                  x1={x(median)}
                  x2={x(median)}
                  y1={middle - 17}
                  y2={middle + 17}
                  className="stroke-fg"
                  style={{ strokeWidth: 2 }}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </ChartFrame>
  );
}
