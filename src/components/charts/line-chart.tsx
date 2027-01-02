"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  colorOf,
  createScale,
  formatCount,
  markerOf,
  ticksOf,
  type ScaleKind,
  type SeriesStyle,
} from "./chart";
import { ChartFrame, useHidden } from "./chart-frame";

export interface ChartPoint {
  readonly x: number;
  readonly y: number;
  /** A band around the value, e.g. the 25th to the 75th percentile. */
  readonly low?: number;
  readonly high?: number;
}
export interface LineSeries extends SeriesStyle {
  readonly points: readonly ChartPoint[];
  /** Drawn dashed and without markers, e.g. a theoretical curve. */
  readonly isReference?: boolean;
}

interface LineChartProps {
  title: string;
  description?: ReactNode;
  xLabel: string;
  yLabel: string;
  series: readonly LineSeries[];
  formatX?: (x: number) => string;
  formatY: (y: number) => string;
  controls?: ReactNode;
  bandLabel?: string;
}

const HEIGHT = 300;
const MARGIN = { top: 12, right: 16, bottom: 40, left: 64 };

/** Width of an element, so that text in the chart keeps its size on every screen. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(260, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

export function LineChart({
  title,
  description,
  xLabel,
  yLabel,
  series,
  formatX = formatCount,
  formatY,
  controls,
  bandLabel,
}: LineChartProps) {
  const { ref, width } = useWidth();
  const svg = useRef<SVGSVGElement>(null);
  const { hidden, toggle } = useHidden();
  const [xKind, setXKind] = useState<ScaleKind>("linear");
  const [yKind, setYKind] = useState<ScaleKind>("linear");
  const [zoom, setZoom] = useState<readonly [number, number] | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState<readonly [number, number] | null>(null);

  const shown = series.filter((s) => !hidden.has(s.id));
  const all = shown.flatMap((s) => s.points);
  const xs = [...new Set(all.map((p) => p.x))].sort((a, b) => a - b);
  const isZoomed = zoom !== null && xs.filter((x) => x >= zoom[0] && x <= zoom[1]).length >= 2;
  const visible = isZoomed ? xs.filter((x) => x >= zoom[0] && x <= zoom[1]) : xs;
  const inView = all.filter((p) => visible.includes(p.x));
  const highest = Math.max(0, ...inView.map((p) => p.high ?? p.y));
  const positives = inView.flatMap((p) => [p.y, p.low ?? p.y]).filter((y) => y > 0);
  const canLogY = positives.length > 0;
  const canLogX = (visible[0] ?? 0) > 0;
  const yScaleKind = yKind === "log" && canLogY ? "log" : "linear";
  const xScaleKind = xKind === "log" && canLogX ? "log" : "linear";
  const x = createScale(
    xScaleKind,
    [visible[0] ?? 0, visible.at(-1) ?? 1],
    [MARGIN.left + 8, width - MARGIN.right - 8],
  );
  const y = createScale(
    yScaleKind,
    [yScaleKind === "log" ? Math.min(...positives) : 0, highest || 1],
    [HEIGHT - MARGIN.bottom, MARGIN.top],
    true,
  );
  const atY = (value: number) =>
    y(yScaleKind === "log" ? Math.max(value, Number.MIN_VALUE) : value);
  const draws = (p: ChartPoint) => visible.includes(p.x) && (yScaleKind === "linear" || p.y > 0);

  const nearest = (clientX: number, element: Element) => {
    const box = element.getBoundingClientRect();
    const at = ((clientX - box.left) / box.width) * width;
    return visible.reduce<number | null>(
      (best, value) =>
        best === null || Math.abs(x(value) - at) < Math.abs(x(best) - at) ? value : best,
      null,
    );
  };
  const current = hover !== null && visible.includes(hover) ? hover : null;
  const tooltipLeft = current === null ? 0 : (x(current) / width) * 100;

  return (
    <ChartFrame
      svg={svg}
      title={title}
      description={description}
      series={series}
      hidden={hidden}
      onToggle={toggle}
      controls={
        <>
          {controls}
          <ScaleToggle axis="Horizontal" kind={xKind} isDisabled={!canLogX} onChange={setXKind} />
          <ScaleToggle axis="Vertical" kind={yKind} isDisabled={!canLogY} onChange={setYKind} />
          {isZoomed && (
            <Button icon={ZoomOut} onClick={() => setZoom(null)}>
              Show all
            </Button>
          )}
        </>
      }
      table={{
        head: [xLabel, ...series.map((s) => s.label)],
        rows: [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))]
          .sort((a, b) => a - b)
          .map((value) => [
            formatX(value),
            ...series.map((s) => {
              const point = s.points.find((p) => p.x === value);
              return point ? formatY(point.y) : "–";
            }),
          ]),
      }}
    >
      <div ref={ref} className="relative">
        <svg
          ref={svg}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={`${title}. ${yLabel} by ${xLabel.toLowerCase()}. Use the arrow keys to read the values, or the Table button for all of them.`}
          tabIndex={0}
          className="block w-full touch-pan-y select-none"
          onKeyDown={(event) => {
            const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (step === 0) return;
            event.preventDefault();
            const at =
              current === null ? (step > 0 ? -1 : visible.length) : visible.indexOf(current);
            setHover(visible[Math.max(0, Math.min(visible.length - 1, at + step))] ?? null);
          }}
          onBlur={() => setHover(null)}
          onPointerLeave={() => {
            setHover(null);
            setDrag(null);
          }}
          onPointerDown={(event) => {
            const at = nearest(event.clientX, event.currentTarget);
            if (event.pointerType === "mouse" && at !== null) setDrag([at, at]);
            setHover(at);
          }}
          onPointerMove={(event) => {
            const at = nearest(event.clientX, event.currentTarget);
            setHover(at);
            if (drag && at !== null) setDrag([drag[0], at]);
          }}
          onPointerUp={() => {
            if (drag && drag[0] !== drag[1]) setZoom([Math.min(...drag), Math.max(...drag)]);
            setDrag(null);
          }}
        >
          {ticksOf(y, yScaleKind, 5).map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-line"
              />
              <text
                x={MARGIN.left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                className="fill-muted text-[11px] tabular-nums"
              >
                {formatY(tick)}
              </text>
            </g>
          ))}
          {ticksOf(x, xScaleKind, Math.max(3, Math.floor(width / 110))).map((tick) => (
            <text
              key={tick}
              x={x(tick)}
              y={HEIGHT - MARGIN.bottom + 18}
              textAnchor="middle"
              className="fill-muted text-[11px] tabular-nums"
            >
              {formatX(tick)}
            </text>
          ))}
          <text
            x={(MARGIN.left + width - MARGIN.right) / 2}
            y={HEIGHT - 4}
            textAnchor="middle"
            className="fill-muted text-[12px]"
          >
            {xLabel}
          </text>
          {drag && drag[0] !== drag[1] && (
            <rect
              data-hover
              x={Math.min(x(drag[0]), x(drag[1]))}
              width={Math.abs(x(drag[1]) - x(drag[0]))}
              y={MARGIN.top}
              height={HEIGHT - MARGIN.bottom - MARGIN.top}
              className="fill-secondary/15"
            />
          )}
          {current !== null && (
            <line
              data-hover
              x1={x(current)}
              x2={x(current)}
              y1={MARGIN.top}
              y2={HEIGHT - MARGIN.bottom}
              className="stroke-muted"
            />
          )}
          {shown.map((s) => {
            const points = s.points.filter(draws);
            const band = points.filter((p) => p.low !== undefined && p.high !== undefined);
            const path = (items: readonly ChartPoint[], value: (p: ChartPoint) => number) =>
              items.map((p) => `${x(p.x).toFixed(1)},${atY(value(p)).toFixed(1)}`).join("L");
            const floor = y.domain()[0] ?? 0;
            return (
              <g key={s.id}>
                {band.length > 1 && (
                  <path
                    d={`M${path(band, (p) => p.high ?? p.y)}L${path([...band].reverse(), (p) => Math.max(floor, p.low ?? p.y))}Z`}
                    style={{ fill: colorOf(s.slot), opacity: 0.14 }}
                  />
                )}
                <path
                  d={`M${path(points, (p) => p.y)}`}
                  style={{
                    fill: "none",
                    stroke: colorOf(s.slot),
                    strokeWidth: 2,
                    strokeLinejoin: "round",
                    ...(s.isReference && { strokeDasharray: "5 5" }),
                  }}
                />
                {!s.isReference &&
                  points.map((p) => (
                    <path
                      key={p.x}
                      d={markerOf(s.slot)}
                      transform={`translate(${x(p.x).toFixed(1)},${atY(p.y).toFixed(1)})`}
                      className="stroke-surface"
                      style={{ fill: colorOf(s.slot), strokeWidth: 1.5 }}
                    />
                  ))}
              </g>
            );
          })}
        </svg>
        {current !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-2 z-10 rounded-md border bg-raised px-3 py-2 text-xs shadow-lg"
            style={
              tooltipLeft > 55
                ? { right: `${100 - tooltipLeft + 2}%` }
                : { left: `${tooltipLeft + 2}%` }
            }
          >
            <p className="font-semibold">
              {xLabel}: {formatX(current)}
            </p>
            <ul className="mt-1 space-y-0.5">
              {shown.map((s) => {
                const point = s.points.find((p) => p.x === current);
                return (
                  point && (
                    <li key={s.id} className="flex items-center gap-1.5 whitespace-nowrap">
                      <svg viewBox="-7 -7 14 14" className="size-3" aria-hidden="true">
                        <path d={markerOf(s.slot)} style={{ fill: colorOf(s.slot) }} />
                      </svg>
                      {s.label}: <span className="font-semibold">{formatY(point.y)}</span>
                      {point.low !== undefined && point.high !== undefined && (
                        <span className="text-muted">
                          {formatY(point.low)} to {formatY(point.high)}
                        </span>
                      )}
                    </li>
                  )
                );
              })}
            </ul>
          </div>
        )}
        <p className="mt-1 text-xs text-muted">
          {bandLabel && `${bandLabel} `}
          {xs.length > 2 && "Drag across the chart to zoom in."}
        </p>
      </div>
    </ChartFrame>
  );
}

function ScaleToggle({
  axis,
  kind,
  isDisabled,
  onChange,
}: {
  axis: string;
  kind: ScaleKind;
  isDisabled: boolean;
  onChange: (kind: ScaleKind) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-xs text-muted">
      <input
        type="checkbox"
        checked={kind === "log"}
        disabled={isDisabled}
        onChange={(e) => onChange(e.target.checked ? "log" : "linear")}
        className="size-3.5 accent-primary"
      />
      {axis} log
    </label>
  );
}
