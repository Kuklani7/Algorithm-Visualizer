"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { CircleCheck, CircleX, Dices } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { LanePanel } from "@/components/compare/lane-panel";
import { Transport } from "@/components/controls/transport";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { defaultValues, execute } from "@/engine/execute";
import { useSyncedPlayback } from "@/hooks/use-synced-playback";
import { CORRECTNESS, PHASES, phaseOf, type Correctness } from "@/learning/correctness";
import { sampleValues } from "@/learning/samples";
import type { AlgorithmModule } from "@/types/algorithm";
import { cx } from "@/utils/format";

const PHASE_NAMES = {
  initialization: "Initialization",
  maintenance: "Maintenance",
  termination: "Termination",
} as const;

export function CorrectnessPage({ requested }: { requested: string | null }) {
  const [id, setId] = useState(requested);
  const entry = CORRECTNESS.find((c) => c.id === id) ?? CORRECTNESS[0];
  const [loaded, setLoaded] = useState<{ id: string; algorithm: AlgorithmModule } | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const wanted = entry?.id;
  useEffect(() => {
    if (!wanted) return;
    let isCurrent = true;
    loadAlgorithm(wanted).then(
      (algorithm) => isCurrent && setLoaded({ id: wanted, algorithm }),
      () => isCurrent && setHasFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, [wanted]);
  if (!entry) return null;

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader title="Why is it correct?">
        <p>
          Each proof rests on a statement that stays true while the algorithm runs. Step through a
          run and see the statement checked on the current state.
        </p>
      </PageHeader>
      <label className="mb-4 block w-fit space-y-1 text-sm font-medium">
        <span className="block">Algorithm</span>
        <select
          value={entry.id}
          onChange={(e) => setId(e.target.value)}
          className={cx(INPUT_CLASS, "h-9 max-w-full font-sans")}
        >
          {CORRECTNESS.map((c) => (
            <option key={c.id} value={c.id}>
              {getEntry(c.id).name}
            </option>
          ))}
        </select>
      </label>
      {hasFailed ? (
        <p role="alert">This algorithm could not be loaded. Check your connection and reload.</p>
      ) : loaded?.id === entry.id ? (
        <Proof key={entry.id} entry={entry} algorithm={loaded.algorithm} />
      ) : (
        <p className="pb-14 text-muted">Loading the algorithm…</p>
      )}
    </MotionConfig>
  );
}

function Proof({ entry, algorithm }: { entry: Correctness; algorithm: AlgorithmModule }) {
  /** 0 is the example of the workspace, every other number a generated input. */
  const [seed, setSeed] = useState(0);
  const { name, time, space } = getEntry(entry.id);
  const runs = useMemo(() => {
    const values = {
      ...defaultValues(algorithm),
      ...(seed > 0 && sampleValues(entry.id, seed)),
    };
    const lane = { id: entry.id, name, module: algorithm, entry: entry.id, time, space };
    return [{ lane, values, ...execute(algorithm, values), metrics: [], answer: null }];
  }, [entry, algorithm, seed, name, time, space]);
  const lengths = useMemo(() => runs.map((r) => r.history.length), [runs]);
  const playback = useSyncedPlayback(runs, lengths);
  const [run] = runs;
  if (!run) return null;
  const index = playback.positions[0] ?? 0;
  const step = run.history.at(index);
  const check = step && entry.check(step, run.values);
  const current = phaseOf(index, run.history.length);

  return (
    <div className="grid gap-4 pb-14 lg:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <section aria-label="Playback" className="rounded-xl border bg-surface">
          <Transport
            index={playback.state.clock}
            total={playback.last + 1}
            isPlaying={playback.state.isPlaying}
            speed={playback.speed}
            onSeek={playback.seek}
            onToggle={playback.toggle}
            onRestart={playback.restart}
            onSpeed={playback.setSpeed}
          />
        </section>
        <LanePanel heading="h2" run={run} lane={0} playback={playback} />
        <Button icon={Dices} onClick={() => setSeed(seed + 1)}>
          Another input
        </Button>
      </div>

      <div className="min-w-0 space-y-4">
        <section aria-label="Claim" className="rounded-xl border bg-surface p-5">
          <h2 className="text-xl leading-snug font-semibold">{entry.claim}</h2>
          <h3 className="mt-4 text-sm font-semibold text-muted">{entry.method}</h3>
          <p className="mt-1 leading-relaxed">{entry.invariant}</p>
          {check && (
            <div
              data-check={check.holds}
              className={cx(
                "mt-4 flex items-start gap-2 rounded-md border px-3 py-2 text-sm leading-relaxed",
                check.holds ? "border-primary/50 bg-primary/10" : "border-(--bad-stroke)",
              )}
            >
              {check.holds ? (
                <CircleCheck className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <CircleX className="mt-1 size-4 shrink-0 text-(--bad-stroke)" aria-hidden="true" />
              )}
              <p>
                <span className="font-semibold">
                  {check.holds ? "True at this step. " : "Violated at this step. "}
                </span>
                {check.text}
              </p>
            </div>
          )}
          <p className="mt-2 text-xs leading-relaxed text-muted">
            The check looks at one step of one input. That is an example. Only the argument below
            covers every input.
          </p>
        </section>
        <section aria-label="Proof" className="rounded-xl border bg-surface p-5">
          <h2 className="text-sm font-semibold">The argument</h2>
          <ol className="mt-3 space-y-3">
            {PHASES.map((phase) => (
              <li
                key={phase}
                aria-current={phase === current ? "step" : undefined}
                className="border-l-2 pl-3 aria-[current=step]:border-primary"
              >
                <h3 className="text-sm font-semibold">
                  {PHASE_NAMES[phase]}
                  {phase === current && <span className="font-normal text-primary"> (now)</span>}
                </h3>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{entry.phases[phase]}</p>
              </li>
            ))}
          </ol>
          <h3 className="mt-5 text-sm font-semibold">What the proof needs</h3>
          <p className="mt-0.5 text-sm leading-relaxed text-muted">{entry.needs}</p>
          <p className="mt-4 text-sm">
            <Link
              href={`/practice?mode=manual&algorithm=${entry.id}`}
              className="font-medium text-secondary hover:underline"
            >
              Practice
            </Link>
            {" or "}
            <Link
              href={getEntry(entry.id).href}
              className="font-medium text-secondary hover:underline"
            >
              open {name}
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
