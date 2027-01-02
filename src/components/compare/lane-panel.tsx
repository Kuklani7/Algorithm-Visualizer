"use client";

import Link from "next/link";
import { useState } from "react";
import { Maximize2, Minimize2, TriangleAlert } from "lucide-react";
import type { LaneRun } from "@/compare/run";
import { Transport } from "@/components/controls/transport";
import { IconButton } from "@/components/ui/icon-button";
import { Legend } from "@/components/visualization/legend";
import { StepViews } from "@/components/visualization/step-views";
import { getEntry } from "@/algorithms/catalog";
import type { PlaybackSpeed } from "@/engine/playback";
import { useLaneTimer, type SyncedPlayback } from "@/hooks/use-synced-playback";

interface LanePanelProps {
  run: LaneRun;
  lane: number;
  playback: SyncedPlayback;
  isExpanded?: boolean;
  onExpand?: () => void;
  /** The level of the name among the headings of the page. */
  heading?: "h2" | "h3";
}

/** One execution of a comparison. */
export function LanePanel({
  run,
  lane,
  playback,
  isExpanded,
  onExpand,
  heading: Heading = "h3",
}: LanePanelProps) {
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  useLaneTimer(playback, lane, speed);
  const controls = playback.lane(lane);
  const index = playback.positions[lane] ?? 0;
  const total = run.history.length;
  const step = run.history.at(index);
  const isDone = total > 0 && index === total - 1;
  const { entry, name, time, space, isFlawed, warning = "Can give wrong answers" } = run.lane;
  const variables = [...Object.entries(step?.vars ?? {}), ...Object.entries(step?.counters ?? {})];

  return (
    <article
      aria-label={name}
      data-lane={run.lane.id}
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-surface"
    >
      <header className="flex items-start gap-2 border-b py-2 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <Heading className="flex flex-wrap items-center gap-x-2 font-semibold">
            {entry ? (
              <Link href={getEntry(entry).href} className="rounded hover:underline">
                {name}
              </Link>
            ) : (
              name
            )}
            {isFlawed && (
              <span className="inline-flex items-center gap-1 rounded border border-(--bad-stroke) px-1.5 text-xs font-medium text-(--bad-stroke)">
                <TriangleAlert className="size-3" aria-hidden="true" />
                {warning}
              </span>
            )}
          </Heading>
          <p className="mt-0.5 flex flex-wrap gap-x-4 text-xs text-muted">
            <span>
              Time <span className="font-mono text-fg">{time}</span>
            </span>
            <span>
              Space <span className="font-mono text-fg">{space}</span>
            </span>
            <span data-status={isDone ? "done" : "running"} className="font-medium">
              {total === 0
                ? "Cannot run"
                : isDone
                  ? "Finished"
                  : `${Math.round((index / Math.max(1, total - 1)) * 100)}% done`}
            </span>
          </p>
        </div>
        {onExpand && (
          <IconButton
            icon={isExpanded ? Minimize2 : Maximize2}
            label={isExpanded ? "Show all panels" : `Expand ${name}`}
            onClick={onExpand}
            tooltip={{ side: "bottom", align: "end" }}
          />
        )}
      </header>

      {step ? (
        <>
          <div className="flex min-h-56 flex-1 flex-wrap content-center items-center justify-center gap-x-8 gap-y-4 overflow-x-auto bg-bg bg-grid p-3">
            <StepViews module={run.lane.module} values={run.values} step={step} slot="stage" />
          </div>
          <div className="border-t px-4 py-1.5">
            <Legend entries={run.lane.module.legend} />
          </div>
          {playback.state.mode === "independent" ? (
            <div className="border-t">
              <Transport
                name={name}
                index={index}
                total={total}
                isPlaying={controls.isPlaying}
                speed={speed}
                operation={step.op}
                onSeek={controls.seek}
                onToggle={controls.toggle}
                onRestart={controls.restart}
                onSpeed={setSpeed}
              />
            </div>
          ) : (
            <p className="border-t px-4 py-1.5 text-xs text-muted tabular-nums">
              Step {index + 1} of {total}
            </p>
          )}
          <div className="space-y-2 border-t px-4 py-3 text-sm leading-relaxed">
            <p className="min-h-11">
              <span className="font-semibold text-highlight">{step.op}. </span>
              {step.text}
            </p>
            {variables.length > 0 && (
              <ul
                aria-label="Variables and counters"
                className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.8rem]"
              >
                {variables.map(([key, value]) => (
                  <li key={key}>
                    <span className="text-muted">{key}</span> {String(value)}
                  </li>
                ))}
              </ul>
            )}
            {step.result && (
              <p
                data-result
                className="rounded-md border border-primary/50 bg-primary/10 px-2.5 py-1.5 font-medium"
              >
                <span className="text-muted">Result: </span>
                {step.result}
              </p>
            )}
            {step.views.some((v) => v.slot !== "stage") && (
              <details>
                <summary className="text-xs font-semibold text-muted">Data structures</summary>
                <div className="flex flex-wrap items-start gap-x-8 gap-y-3 pt-2">
                  <StepViews
                    module={run.lane.module}
                    values={run.values}
                    step={step}
                    slot="panel"
                  />
                </div>
              </details>
            )}
          </div>
        </>
      ) : (
        <p role="alert" className="flex-1 p-4 text-sm leading-relaxed">
          <span className="font-semibold">{name} cannot run on this input. </span>
          {run.issue?.message}
        </p>
      )}
    </article>
  );
}
