"use client";

import { useState, type ReactNode, type RefObject } from "react";
import { ChartLine, ImageDown, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { download, fileName } from "@/storage/files";
import { cx } from "@/utils/format";
import { chartToPng, colorOf, markerOf, type SeriesStyle } from "./chart";

interface ChartFrameProps {
  title: string;
  description?: ReactNode;
  series: readonly SeriesStyle[];
  hidden: ReadonlySet<string>;
  onToggle: (id: string) => void;
  controls?: ReactNode;
  /** The same numbers as a table, for everyone who cannot or does not want to read a chart. */
  table: { readonly head: readonly string[]; readonly rows: readonly (readonly string[])[] };
  /** The drawn chart, for the image download. */
  svg: RefObject<SVGSVGElement | null>;
  children: ReactNode;
}

/** Heading, legend, table view and image download around a chart. */
export function ChartFrame({
  title,
  description,
  series,
  hidden,
  onToggle,
  controls,
  table,
  svg,
  children,
}: ChartFrameProps) {
  const [isTable, setTable] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const save = async () => {
    if (!svg.current) return;
    try {
      const shown = series.filter((s) => !hidden.has(s.id));
      download(fileName(title, "png"), await chartToPng(svg.current, title, shown));
      setProblem(null);
    } catch {
      setProblem(
        "The image could not be created in this browser. The table can be copied instead.",
      );
    }
  };
  return (
    <section aria-label={title} className="min-w-0 rounded-xl border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {controls}
          <Button
            icon={isTable ? ChartLine : Table2}
            aria-pressed={isTable}
            onClick={() => setTable(!isTable)}
          >
            {isTable ? "Chart" : "Table"}
          </Button>
          {!isTable && (
            <Button icon={ImageDown} onClick={() => void save()}>
              Image
            </Button>
          )}
        </div>
      </div>
      <div className="space-y-3 p-4">
        {description && <p className="text-sm leading-relaxed text-muted">{description}</p>}
        {problem && (
          <p role="alert" className="text-sm font-medium text-highlight">
            {problem}
          </p>
        )}
        {series.length > 1 && (
          <ul aria-label={`Series in ${title}`} className="flex flex-wrap gap-x-1 gap-y-1">
            {series.map(({ id, label, slot }) => {
              const isOn = !hidden.has(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => onToggle(id)}
                    className={cx(
                      "flex items-center gap-1.5 rounded-md px-2 py-1 text-sm hover:bg-raised",
                      !isOn && "text-muted line-through opacity-60",
                    )}
                  >
                    <svg viewBox="-7 -7 14 14" className="size-3.5" aria-hidden="true">
                      <path d={markerOf(slot)} style={{ fill: colorOf(slot) }} />
                    </svg>
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {isTable ? (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface text-muted">
                <tr className="border-b">
                  {table.head.map((h) => (
                    <th key={h} scope="col" className="py-1.5 pr-5 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {table.rows.map((row, i) => (
                  <tr key={i} className="border-b last:border-0">
                    {row.map((cell, j) => (
                      <td key={j} className="py-1.5 pr-5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/** Which series are hidden. */
export function useHidden() {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setHidden((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return { hidden, toggle };
}
