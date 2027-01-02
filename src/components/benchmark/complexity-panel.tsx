"use client";

import { useState } from "react";
import { closestCurve, CURVES, doublings, growthExponent, normalize } from "@/benchmark/complexity";
import { coresOf } from "@/benchmark/config";
import type { Experiment, Row } from "@/benchmark/experiment";
import { getFamily } from "@/benchmark/families";
import { formatCount, formatTime } from "@/components/charts/chart";
import { LineChart, type LineSeries } from "@/components/charts/line-chart";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { cx } from "@/utils/format";

const TIME = "time";
const EXPECTED = "expected";

/** Puts a theoretical curve next to the measurements of one algorithm. */
export function ComplexityPanel({
  experiment,
  rows,
  slots,
}: {
  experiment: Experiment;
  rows: readonly Row[];
  slots: ReadonlyMap<string, number>;
}) {
  const { config } = experiment;
  const family = getFamily(config.family);
  const cores = coresOf(config).filter((c) => rows.some((r) => r.core === c.id && r.statistics));
  const [chosen, setChosen] = useState<string | null>(null);
  const [curve, setCurve] = useState<string>(EXPECTED);
  const [source, setSource] = useState<string>(TIME);
  const core = cores.find((c) => c.id === chosen) ?? cores[0];
  if (!core || !family || config.sweep === "density") return null;

  const own = rows.filter((r) => r.core === core.id && r.statistics);
  const counted = family.metrics.find((m) => own.some((r) => r.measurement.ops[m] !== undefined));
  const isTime = source === TIME || !counted;
  const points = own.flatMap((r) => {
    const y = isTime ? r.statistics?.median : r.measurement.ops[counted];
    return y === undefined ? [] : [{ x: r.measurement.size, y }];
  });
  const expected = (size: number) => {
    const row = own.find((r) => r.measurement.size === size);
    return row ? core.growth(row.measurement.dimensions, config.distribution) : NaN;
  };
  const theory = CURVES.find((c) => c.id === curve);
  const label = theory?.label ?? core.growthLabel(config.distribution);
  const exponent = growthExponent(points);
  const closest = closestCurve(points);
  const pairs = doublings(points);
  const sizes = own[own.length - 1]?.measurement.dimensions ?? {};
  const series: LineSeries[] = [
    { id: core.id, label: core.name, slot: slots.get(core.id) ?? 0, points },
    {
      id: "theory",
      label: `Theory: ${label}`,
      slot: ((slots.get(core.id) ?? 0) + 1) % 8,
      points: normalize(points, theory?.f ?? expected),
      isReference: true,
    },
  ];
  const select = (
    name: string,
    value: string,
    set: (v: string) => void,
    options: readonly (readonly [string, string])[],
  ) => (
    <label className="flex items-center gap-1.5 text-xs text-muted">
      {name}
      <select
        value={value}
        onChange={(e) => set(e.target.value)}
        className={cx(INPUT_CLASS, "max-w-48 font-sans")}
      >
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <LineChart
        title="Theory and measurement"
        description="The dashed curve is theoretical. It is scaled to meet the measurement at the largest size, so only its shape can be compared, not its height."
        xLabel={family.sizeName}
        yLabel={isTime ? "Median time" : "Operations"}
        formatY={isTime ? formatTime : formatCount}
        series={series}
        controls={
          <>
            {select(
              "Algorithm",
              core.id,
              setChosen,
              cores.map((c) => [c.id, c.name]),
            )}
            {select("Curve", curve, setCurve, [
              [EXPECTED, `Expected, ${core.growthLabel(config.distribution)}`],
              ...CURVES.map((c) => [c.id, c.label] as const),
            ])}
            {counted &&
              select("Values", isTime ? TIME : "ops", setSource, [
                [TIME, "Time"],
                ["ops", "Operations"],
              ])}
          </>
        }
      />
      <section aria-label="Estimated growth" className="rounded-xl border bg-surface">
        <h3 className="border-b px-4 py-3 text-sm font-semibold">
          Estimated growth of {core.name}
        </h3>
        <div className="space-y-3 p-4 text-sm leading-relaxed">
          <dl className="space-y-2">
            <div>
              <dt className="text-muted">Worst case in theory</dt>
              <dd className="font-mono">{core.time}</dd>
            </div>
            <div>
              <dt className="text-muted">Expected for this data</dt>
              <dd className="font-mono">{core.growthLabel(config.distribution)}</dd>
            </div>
            <div>
              <dt className="text-muted">Closest simple curve, estimated</dt>
              <dd>
                {closest ? (
                  <span className="font-mono">{closest.label}</span>
                ) : (
                  "Needs at least 4 sizes"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Estimated exponent</dt>
              <dd>
                {exponent === null
                  ? "Needs at least 3 sizes"
                  : `about n^${exponent.toFixed(2)} over this range`}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Largest input</dt>
              <dd className="font-mono">
                {Object.entries(sizes)
                  .map(([k, v]) => `${k} = ${v.toLocaleString("en")}`)
                  .join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Auxiliary space in theory</dt>
              <dd className="font-mono">{core.space}</dd>
            </div>
          </dl>
          {pairs.length > 0 && (
            <table className="w-full text-left tabular-nums">
              <caption className="pb-1 text-left text-muted">When the size about doubles</caption>
              <thead className="text-muted">
                <tr className="border-b">
                  <th scope="col" className="py-1 font-medium">
                    Sizes
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Factor
                  </th>
                </tr>
              </thead>
              <tbody>
                {pairs.map((p) => (
                  <tr key={p.from} className="border-b last:border-0">
                    <td className="py-1">
                      {formatCount(p.from)} → {formatCount(p.to)}
                    </td>
                    <td className="py-1">{p.ratio.toFixed(2)}×</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="text-muted">
            For doubled sizes, linear growth gives a factor near 2 and quadratic growth one near 4.
            These are estimates from a few sizes. Measurements can suggest how an algorithm grows,
            but they cannot prove it.
          </p>
        </div>
      </section>
    </div>
  );
}
