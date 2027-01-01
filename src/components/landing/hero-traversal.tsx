"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { bfs } from "@/algorithms/graph/bfs";
import { IconButton } from "@/components/ui/icon-button";
import { GraphScene } from "@/components/visualization/graph-scene";
import { SequenceView } from "@/components/visualization/sequence-view";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { TRAVERSAL_EXAMPLE } from "@/data/default-graph";
import { execute } from "@/engine/execute";

const HISTORY = execute(bfs, { graph: TRAVERSAL_EXAMPLE }).history;
/** Mid-run, so there is something to see before (or without) animation. */
const FIRST_INDEX = 14;
const STEP_MS = 1100;
const HOLD_AT_END_MS = 3500;

/** Loops the real BFS execution on the playground's example graph. */
export function HeroTraversal() {
  const [index, setIndex] = useState(FIRST_INDEX);
  const [choice, setChoice] = useState<boolean | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const isPlaying = choice ?? !prefersReducedMotion;
  const isLast = index === HISTORY.length - 1;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % HISTORY.length),
      isLast ? HOLD_AT_END_MS : STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [index, isPlaying, isLast]);

  const step = HISTORY.at(index);
  if (!step) return null;
  const graph = step.views.find((v) => v.kind === "graph") ?? null;
  const queue = step.views.find((v) => v.kind === "sequence");

  return (
    <figure className="overflow-hidden rounded-2xl border bg-surface">
      <svg
        viewBox="10 0 660 440"
        role="img"
        aria-label="Breadth-first search running on an eight-vertex graph"
        className="block w-full bg-bg bg-grid"
      >
        <GraphScene input={TRAVERSAL_EXAMPLE} view={graph} showSource />
      </svg>
      <figcaption className="border-t text-sm">
        <div className="flex h-12 items-center gap-3 border-b pr-2 pl-4">
          <span className="font-semibold">Queue</span>
          <div className="min-w-0 flex-1 overflow-hidden">
            {queue && <SequenceView view={queue} />}
          </div>
          <IconButton
            icon={isPlaying ? Pause : Play}
            label={isPlaying ? "Pause animation" : "Play animation"}
            onClick={() => setChoice(!isPlaying)}
            tooltip={{ align: "end" }}
          />
        </div>
        <p className="h-16 px-4 py-2.5 leading-relaxed text-muted">{step.text}</p>
      </figcaption>
    </figure>
  );
}
