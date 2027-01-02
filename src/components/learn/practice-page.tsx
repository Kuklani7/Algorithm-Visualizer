"use client";

import { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { Dices } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { INPUT_CLASS, NumberInput } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { AREAS, areaOf } from "@/learning/areas";
import { EXERCISES, getExercise } from "@/learning/manual";
import { isPredictable, PREDICTABLE, type PredictableId } from "@/learning/predictions";
import type { AlgorithmId, AlgorithmModule } from "@/types/algorithm";
import { cx } from "@/utils/format";
import { ManualRun } from "./manual-run";
import { PredictionSession } from "./prediction-session";

const MODES = [
  { value: "predict", label: "Predict the next step" },
  { value: "manual", label: "Manual execution" },
] as const;
type Mode = (typeof MODES)[number]["value"];
const MAX_SEED = 99_999;

export function PracticePage({
  requested,
}: {
  requested: { mode: string | null; algorithm: string | null };
}) {
  const [mode, setMode] = useState<Mode>(requested.mode === "manual" ? "manual" : "predict");
  const [chosen, setChosen] = useState(requested.algorithm ?? "bfs");
  const [seed, setSeed] = useState(1);
  const exercise = getExercise(chosen) ?? EXERCISES[0];
  const prediction = isPredictable(chosen) ? chosen : "bfs";
  const available: readonly AlgorithmId[] =
    mode === "predict" ? PREDICTABLE : EXERCISES.map((e) => e.id);
  const selected = mode === "predict" ? prediction : (exercise?.id ?? "bfs");
  const another = () => setSeed((s) => (s + 1) % (MAX_SEED + 1));

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader title="Practice">
        <p>
          {mode === "predict"
            ? "An algorithm runs on a small input and stops before a decision. Say what happens next. The rest of the run stays hidden until you have answered."
            : "You are the algorithm. Make every decision yourself. All valid choices are accepted, even when AlgoScope would break a tie in another way."}
        </p>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-end gap-x-5 gap-y-3">
        <SegmentedControl
          label="Kind of practice"
          value={mode}
          options={MODES}
          onChange={setMode}
        />
        <label className="space-y-1 text-sm font-medium">
          <span className="block">Algorithm</span>
          <select
            value={selected}
            onChange={(e) => setChosen(e.target.value)}
            className={cx(INPUT_CLASS, "h-9 max-w-full font-sans")}
          >
            {AREAS.map((area) => {
              const ids = available.filter((id) => areaOf(id) === area);
              return (
                ids.length > 0 && (
                  <optgroup key={area} label={area}>
                    {ids.map((id) => (
                      <option key={id} value={id}>
                        {getEntry(id).name}
                      </option>
                    ))}
                  </optgroup>
                )
              );
            })}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span className="block">Seed</span>
          <NumberInput
            value={seed}
            min={0}
            max={MAX_SEED}
            onCommit={setSeed}
            className="h-9 w-24"
          />
        </label>
        <Button icon={Dices} className="h-9" onClick={another}>
          Another input
        </Button>
      </div>
      <div className="pb-14">
        {mode === "manual" && exercise ? (
          <ManualRun
            key={`${exercise.id}-${seed}`}
            exercise={exercise}
            seed={seed}
            onNewInput={another}
          />
        ) : (
          <Prediction key={prediction} id={prediction} seed={seed} onNewInput={another} />
        )}
      </div>
    </MotionConfig>
  );
}

function Prediction({
  id,
  seed,
  onNewInput,
}: {
  id: PredictableId;
  seed: number;
  onNewInput: () => void;
}) {
  const [algorithm, setAlgorithm] = useState<AlgorithmModule | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    let isCurrent = true;
    loadAlgorithm(id).then(
      (loaded) => isCurrent && setAlgorithm(loaded),
      () => isCurrent && setHasFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, [id]);
  if (hasFailed)
    return (
      <p role="alert">This algorithm could not be loaded. Check your connection and reload.</p>
    );
  if (!algorithm) return <p className="text-muted">Loading the algorithm…</p>;
  return (
    <PredictionSession
      key={seed}
      id={id}
      algorithm={algorithm}
      seed={seed}
      onNewInput={onNewInput}
    />
  );
}
