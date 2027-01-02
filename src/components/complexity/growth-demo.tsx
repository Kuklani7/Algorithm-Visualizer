"use client";

import { useState } from "react";
import { formatCount } from "@/components/charts/chart";
import { LineChart } from "@/components/charts/line-chart";
import { NumberInput } from "@/components/inputs/draft-input";
import { durationOf, GROWTH, growthPoints, MAX_N, MAX_VALUE } from "@/learning/growth";

export function GrowthDemo() {
  const [max, setMax] = useState(20);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <label className="flex min-w-60 flex-1 items-center gap-3 font-medium">
          Largest n
          <input
            type="range"
            min={2}
            max={100}
            value={Math.min(100, max)}
            onChange={(e) => setMax(e.target.valueAsNumber)}
            className="min-w-0 flex-1 accent-primary"
          />
        </label>
        <NumberInput
          aria-label="Largest n, as a number"
          value={max}
          min={2}
          max={MAX_N}
          onCommit={setMax}
        />
      </div>
      <LineChart
        title="Growth of common running times"
        description="Hide curves with the legend, or switch to a logarithmic axis to see all of them at once. Values above a quadrillion are not drawn."
        xLabel="n"
        yLabel="Operations"
        formatY={formatCount}
        series={GROWTH.map((g, slot) => ({
          id: g.id,
          label: `${g.name}: ${g.label}`,
          slot,
          points: growthPoints(g.id, max),
          isReference: max > 20,
        }))}
      />
      <div className="overflow-x-auto rounded-xl border bg-surface">
        <table className="w-full text-left text-sm">
          <caption className="border-b px-4 py-2.5 text-left">
            <span className="font-semibold">With n = {max.toLocaleString("en-US")}.</span>{" "}
            <span className="text-muted">
              The time assumes a billion operations per second. It is a calculation, not a
              measurement.
            </span>
          </caption>
          <thead className="text-muted">
            <tr className="border-b">
              {["Growth", "Operations", "Time", "When n doubles"].map((h) => (
                <th key={h} scope="col" className="px-4 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {GROWTH.map((g) => {
              const value = g.f(max);
              const ratio = g.f(2 * max) / value;
              const isHuge = value > MAX_VALUE;
              return (
                <tr key={g.id} className="border-b last:border-0">
                  <th scope="row" className="px-4 py-2 font-medium">
                    {g.name} <span className="font-mono font-normal text-muted">{g.label}</span>
                  </th>
                  <td className="px-4 py-2">{isHuge ? "over 10¹⁵" : formatCount(value)}</td>
                  <td className="px-4 py-2">{durationOf(value)}</td>
                  <td className="px-4 py-2">
                    {isHuge || ratio > 1e6
                      ? "over a million times more"
                      : `${formatCount(ratio)} times`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
