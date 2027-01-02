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

interface TransportProps {
  index: number;
  total: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  onSeek: (index: number) => void;
  onToggle: () => void;
  onRestart: () => void;
  onSpeed: (speed: PlaybackSpeed) => void;
  /** What is being played, when a page has more than one of these. */
  name?: string;
  /** Operation at the current step, for the timeline's description. */
  operation?: string;
  /** Mention the keyboard shortcuts in the tooltips. */
  shortcuts?: boolean;
}

/** Playback controls without any state of their own. */
export function Transport({
  index,
  total,
  isPlaying,
  speed,
  onSeek,
  onToggle,
  onRestart,
  onSpeed,
  name,
  operation,
  shortcuts = false,
}: TransportProps) {
  const last = Math.max(total - 1, 0);
  const isEmpty = total === 0;
  const atStart = isEmpty || index === 0;
  const atEnd = isEmpty || index === last;
  const suffix = name ? `, ${name}` : "";
  const control = (label: string, key: string) => ({
    label: `${label}${suffix}`,
    hint: shortcuts ? `${label} (${key})` : label,
  });
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-2 py-1.5">
      <div role="group" aria-label={`Playback${suffix}`} className="flex items-center">
        <IconButton
          icon={RotateCcw}
          {...control("Restart", "R")}
          disabled={isEmpty}
          onClick={onRestart}
        />
        <IconButton
          icon={ChevronFirst}
          {...control("Jump to beginning", "Home")}
          disabled={atStart}
          onClick={() => onSeek(0)}
        />
        <IconButton
          icon={StepBack}
          {...control("Previous step", "←")}
          disabled={atStart}
          onClick={() => onSeek(index - 1)}
        />
        <IconButton
          icon={isPlaying ? Pause : Play}
          {...control(isPlaying ? "Pause" : "Play", "Space")}
          active
          disabled={isEmpty}
          onClick={onToggle}
          className="mx-1.5"
        />
        <IconButton
          icon={StepForward}
          {...control("Next step", "→")}
          disabled={atEnd}
          onClick={() => onSeek(index + 1)}
        />
        <IconButton
          icon={ChevronLast}
          {...control("Jump to end", "End")}
          disabled={atEnd}
          onClick={() => onSeek(last)}
        />
      </div>

      <input
        type="range"
        aria-label={`Execution timeline${suffix}`}
        aria-valuetext={
          isEmpty
            ? "No execution available"
            : `Step ${index + 1} of ${total}${operation ? `: ${operation}` : ""}`
        }
        min={0}
        max={last}
        value={index}
        disabled={isEmpty}
        onChange={(event) => onSeek(event.target.valueAsNumber)}
        style={{ "--progress": `${last === 0 ? 0 : (index / last) * 100}%` } as CSSProperties}
        className="timeline order-last w-full min-w-24 flex-1 basis-full sm:order-none sm:basis-0"
      />

      <p className="min-w-26 text-sm tabular-nums">
        Step {isEmpty ? 0 : index + 1} of {total}
      </p>
      <label className="flex items-center gap-2 text-sm text-muted">
        <span className="max-2xl:sr-only">Speed{suffix}</span>
        <select
          value={speed}
          onChange={(event) => {
            const next = PLAYBACK_SPEEDS.find((s) => s === Number(event.target.value));
            if (next) onSpeed(next);
          }}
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
