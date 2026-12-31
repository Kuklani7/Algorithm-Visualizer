"use client";

import type { CSSProperties } from "react";
import {
  ChevronFirst,
  ChevronLast,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
} from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { PLAYBACK_SPEEDS, type PlaybackSpeed } from "@/engine/playback";
import { selectStep, usePlaygroundStore } from "@/store/playground-store";

export function PlaybackBar() {
  const { index, isPlaying } = usePlaygroundStore((s) => s.playback);
  const total = usePlaygroundStore((s) => s.history.length);
  const speed = usePlaygroundStore((s) => s.speed);
  const step = usePlaygroundStore(selectStep);
  const { play, pause, restart, seek, setSpeed } = usePlaygroundStore.getState();

  const last = Math.max(total - 1, 0);
  const isEmpty = total === 0;
  const atStart = isEmpty || index === 0;
  const atEnd = isEmpty || index === last;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
      <div role="group" aria-label="Playback" className="flex items-center">
        <IconButton icon={RotateCcw} label="Restart" disabled={isEmpty} onClick={restart} />
        <IconButton
          icon={ChevronFirst}
          label="Jump to beginning"
          disabled={atStart}
          onClick={() => seek(0)}
        />
        <IconButton
          icon={StepBack}
          label="Previous step"
          hint="Previous step (←)"
          disabled={atStart}
          onClick={() => seek(index - 1)}
        />
        <IconButton
          icon={isPlaying ? Pause : Play}
          label={isPlaying ? "Pause" : "Play"}
          hint={isPlaying ? "Pause (Space)" : "Play (Space)"}
          active
          disabled={isEmpty}
          onClick={isPlaying ? pause : play}
          className="mx-1.5"
        />
        <IconButton
          icon={StepForward}
          label="Next step"
          hint="Next step (→)"
          disabled={atEnd}
          onClick={() => seek(index + 1)}
        />
        <IconButton
          icon={ChevronLast}
          label="Jump to end"
          disabled={atEnd}
          onClick={() => seek(last)}
        />
      </div>

      <input
        type="range"
        aria-label="Execution timeline"
        aria-valuetext={
          step ? `Step ${index + 1} of ${total}: ${step.operation}` : "No execution available"
        }
        min={0}
        max={last}
        value={index}
        disabled={isEmpty}
        onChange={(event) => seek(event.target.valueAsNumber)}
        style={{ "--progress": `${last === 0 ? 0 : (index / last) * 100}%` } as CSSProperties}
        className="timeline order-last w-full min-w-32 flex-1 basis-full sm:order-none sm:basis-0"
      />

      <p className="min-w-28 text-sm tabular-nums">
        Step {isEmpty ? 0 : index + 1} of {total}
      </p>
      <label className="flex items-center gap-2 text-sm text-muted">
        <span className="max-xl:sr-only">Speed</span>
        <select
          value={speed}
          onChange={(event) => setSpeed(Number(event.target.value) as PlaybackSpeed)}
          className="h-8 rounded-md border bg-surface px-1.5 text-fg"
        >
          {PLAYBACK_SPEEDS.map((value) => (
            <option key={value} value={value}>
              {value}x
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
