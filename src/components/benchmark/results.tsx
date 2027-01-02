"use client";

import { useState } from "react";
import { coresOf, pointsOf } from "@/benchmark/config";
import { rowsOf, type Experiment, type Row } from "@/benchmark/experiment";
import { getFamily } from "@/benchmark/families";
import { speedup } from "@/benchmark/statistics";
import { OPS, type OpKey } from "@/benchmark/types";
import { BarChart } from "@/components/charts/bar-chart";
import { assignSlots, formatCount, formatTime } from "@/components/charts/chart";
import { DistributionChart } from "@/components/charts/distribution-chart";
import { LineChart } from "@/components/charts/line-chart";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Panel } from "@/components/ui/panel";
import { cx } from "@/utils/format";
import { ComplexityPanel } from "./complexity-panel";

const SELECT = cx(INPUT_CLASS, "font-sans");

/** Value on the horizontal axis of a measurement. */
export function axisOf(experiment: Experiment) {
  const { config } = experiment;
  const points = pointsOf(config);
  const family = getFamily(config.family);
  return config.sweep === "density"
    ? {
        label: "Share of all possible edges (%)",
        name: "density",
        valueOf: (row: Row) => (points[row.measurement.point]?.density ?? 0) * 100,
        format: (x: number) => `${formatCount(x)}%`,
      }
    : {
        label: family?.sizeName ?? "Size",
        name: "size",
        valueOf: (row: Row) => row.measurement.size,
        format: formatCount,
      };
}

export function Results({ experiment, isRunning }: { experiment: Experiment; isRunning: boolean }) {
  const family = getFamily(experiment.config.family);
  const rows = rowsOf(experiment);
  const cores = coresOf(experiment.config);
  const axis = axisOf(experiment);
  const slots = assignSlots(
    cores.map((c) => c.id),
    family?.cores.map((c) => c.id) ?? [],
  );
  const style = (id: string, name: string) => ({ id, label: name, slot: slots.get(id) ?? 0 });

  const metrics = (family?.metrics ?? []).filter((key) =>
    rows.some((r) => r.measurement.ops[key] !== undefined),
  );
  const [chosenMetric, setMetric] = useState<OpKey | null>(null);
  const metric = chosenMetric && metrics.includes(chosenMetric) ? chosenMetric : metrics[0];

  const timed = rows.filter((r) => r.statistics);
  const sizes = [...new Set(timed.map(axis.valueOf))].sort((a, b) => a - b);
  const [chosenSize, setSize] = useState<number | null>(null);
  const size = chosenSize !== null && sizes.includes(chosenSize) ? chosenSize : sizes.at(-1);
  const atSize = timed.filter((r) => axis.valueOf(r) === size);

  const [chosenBaseline, setBaseline] = useState<string | null>(null);
  const baseline = atSize.find((r) => r.core === chosenBaseline) ?? atSize[0];
  const timeOf = (r: Row | undefined) =>
    r?.statistics ? { median: r.statistics.median, isReliable: r.isReliable } : null;

  const unreliable = rows.filter((r) => r.measurement.belowResolution);
  const notable = rows.filter((r) => r.measurement.message && r.measurement.status !== "ok");
  const sizeSelect = (
    <label className="flex items-center gap-1.5 text-xs text-muted">
      At {axis.name}
      <select
        value={size ?? ""}
        onChange={(e) => setSize(Number(e.target.value))}
        className={SELECT}
      >
        {sizes.map((s) => (
          <option key={s} value={s}>
            {axis.format(s)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-4" data-results={isRunning ? "running" : experiment.status}>
      {atSize.length > 0 && (
        <ul aria-label="Summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {atSize.map((r) => (
            <li key={r.core} className="rounded-xl border bg-surface p-4">
              <p className="text-sm font-semibold">{r.name}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {r.isReliable && r.statistics
                  ? formatTime(r.statistics.median)
                  : "Too short to time"}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                median of {r.measurement.samples.length} trials at {axis.name}{" "}
                {size !== undefined && axis.format(size)}
                {r.measurement.batch > 1 &&
                  `, ${formatCount(r.measurement.batch)} executions per trial`}
              </p>
            </li>
          ))}
        </ul>
      )}
      {(unreliable.length > 0 || notable.length > 0) && (
        <ul className="list-disc space-y-1 rounded-xl border border-highlight/60 bg-highlight/10 py-3 pr-4 pl-8 text-sm leading-relaxed">
          {unreliable.length > 0 && (
            <li>
              Some times are below what the clock of this browser can resolve (
              {[...new Set(unreliable.map((r) => r.name))].join(", ")}). They are left out of the
              speedups.
            </li>
          )}
          {notable.map((r) => (
            <li key={`${r.core}-${r.measurement.point}`}>
              {r.name} at {axis.name} {axis.format(axis.valueOf(r))}: {r.measurement.message}
            </li>
          ))}
        </ul>
      )}

      {timed.length > 0 && (
        <LineChart
          title="Median running time"
          description="Measured in this browser. Times differ between machines and between runs."
          xLabel={axis.label}
          yLabel="Median time"
          formatX={axis.format}
          formatY={formatTime}
          bandLabel="The shaded band reaches from the 25th to the 75th percentile."
          series={cores.map((c) => ({
            ...style(c.id, c.name),
            points: timed
              .filter((r) => r.core === c.id)
              .map((r) => ({
                x: axis.valueOf(r),
                y: r.statistics?.median ?? 0,
                low: r.statistics?.p25,
                high: r.statistics?.p75,
              })),
          }))}
        />
      )}

      {metric && (
        <LineChart
          title="Counted operations"
          description="Counted in a separate execution, so counting does not slow down the timed ones. These numbers are exact and the same on every machine."
          xLabel={axis.label}
          yLabel={OPS[metric]}
          formatX={axis.format}
          formatY={formatCount}
          controls={
            <label className="flex items-center gap-1.5 text-xs text-muted">
              Operation
              <select
                value={metric}
                onChange={(e) => setMetric(metrics.find((m) => m === e.target.value) ?? null)}
                className={SELECT}
              >
                {metrics.map((m) => (
                  <option key={m} value={m}>
                    {OPS[m]}
                  </option>
                ))}
              </select>
            </label>
          }
          series={cores.flatMap((c) => {
            const points = rows.flatMap((r) => {
              const value = r.measurement.ops[metric];
              return r.core === c.id && value !== undefined
                ? [{ x: axis.valueOf(r), y: value }]
                : [];
            });
            return points.length > 0 ? [{ ...style(c.id, c.name), points }] : [];
          })}
        />
      )}

      {!isRunning && timed.length > 0 && (
        <>
          <div className="grid gap-4 2xl:grid-cols-2">
            {baseline && atSize.length > 1 && (
              <BarChart
                title="Speedup"
                description="Median time of the baseline divided by the median time of each algorithm. Above 1 is faster than the baseline, for this data and this size only."
                valueLabel="Speedup"
                format={(v) => `${formatCount(v)}×`}
                mark={{ at: 1, label: "baseline" }}
                controls={
                  <>
                    <label className="flex items-center gap-1.5 text-xs text-muted">
                      Baseline
                      <select
                        value={baseline.core}
                        onChange={(e) => setBaseline(e.target.value)}
                        className={SELECT}
                      >
                        {atSize.map((r) => (
                          <option key={r.core} value={r.core}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {sizeSelect}
                  </>
                }
                bars={atSize.map((r) => ({
                  ...style(r.core, r.name),
                  value: speedup(timeOf(baseline), timeOf(r)),
                  missing: "no reliable time",
                }))}
              />
            )}
            <DistributionChart
              title="Distribution of the trials"
              description="Every dot is one trial. The line is the median and the box covers the middle half. Nothing is left out, including outliers."
              controls={sizeSelect}
              items={atSize.flatMap((r) =>
                r.statistics
                  ? [
                      {
                        ...style(r.core, r.name),
                        samples: r.measurement.samples,
                        statistics: r.statistics,
                      },
                    ]
                  : [],
              )}
            />
          </div>
          <ComplexityPanel experiment={experiment} rows={rows} slots={slots} />
        </>
      )}

      {timed.length > 0 && <StatisticsTable rows={timed} axis={axis} metrics={metrics} />}
    </div>
  );
}

const COLUMNS = [
  ["Median", "The middle trial. Half of the trials were faster."],
  ["Mean", "The average. One slow trial can move it a lot."],
  ["Min", "The fastest trial."],
  ["Max", "The slowest trial."],
  ["SD", "Sample standard deviation: the typical distance from the mean, divided by n − 1."],
  ["P25", "A quarter of the trials were faster. Interpolated between the closest ranks."],
  ["P75", "Three quarters of the trials were faster."],
  ["P95", "95% of the trials were faster."],
  ["IQR", "P75 minus P25, the width of the middle half."],
] as const;

function StatisticsTable({
  rows,
  axis,
  metrics,
}: {
  rows: readonly Row[];
  axis: ReturnType<typeof axisOf>;
  metrics: readonly OpKey[];
}) {
  return (
    <Panel title="Statistics">
      <div className="max-h-120 overflow-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="sticky top-0 bg-surface text-muted">
            <tr className="border-b">
              <th scope="col" className="py-1.5 pr-4 font-medium">
                Algorithm
              </th>
              <th scope="col" className="py-1.5 pr-4 font-medium">
                {axis.label}
              </th>
              <th scope="col" className="py-1.5 pr-4 font-medium">
                Trials
              </th>
              {COLUMNS.map(([name, help]) => (
                <th key={name} scope="col" className="py-1.5 pr-4 font-medium">
                  <abbr
                    title={help}
                    className="cursor-help no-underline decoration-dotted hover:underline"
                  >
                    {name}
                  </abbr>
                </th>
              ))}
              {metrics.map((m) => (
                <th key={m} scope="col" className="py-1.5 pr-4 font-medium">
                  {OPS[m]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((r) => {
              const s = r.statistics;
              return (
                s && (
                  <tr key={`${r.core}-${r.measurement.point}`} className="border-b last:border-0">
                    <th scope="row" className="py-1.5 pr-4 font-normal">
                      {r.name}
                    </th>
                    <td className="py-1.5 pr-4">{axis.format(axis.valueOf(r))}</td>
                    <td className="py-1.5 pr-4">{s.count}</td>
                    {[s.median, s.mean, s.min, s.max, s.deviation, s.p25, s.p75, s.p95, s.iqr].map(
                      (value, i) => (
                        <td key={i} className={cx("py-1.5 pr-4", !r.isReliable && "text-muted")}>
                          {formatTime(value)}
                        </td>
                      ),
                    )}
                    {metrics.map((m) => (
                      <td key={m} className="py-1.5 pr-4">
                        {r.measurement.ops[m] === undefined
                          ? "–"
                          : r.measurement.ops[m].toLocaleString("en")}
                      </td>
                    ))}
                  </tr>
                )
              );
            })}
          </tbody>
        </table>
      </div>
      <details className="mt-3 text-sm text-muted">
        <summary>What the columns mean</summary>
        <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
          {COLUMNS.map(([name, help]) => (
            <div key={name} className="contents">
              <dt className="font-medium text-fg">{name}</dt>
              <dd>{help}</dd>
            </div>
          ))}
        </dl>
      </details>
    </Panel>
  );
}
