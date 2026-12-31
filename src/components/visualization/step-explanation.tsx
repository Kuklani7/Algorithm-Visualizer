"use client";

import { selectStep, usePlaygroundStore } from "@/store/playground-store";

export function StepExplanation() {
  const step = usePlaygroundStore(selectStep);
  const isPlaying = usePlaygroundStore((s) => s.playback.isPlaying);
  return (
    // Announced while stepping manually; continuous playback would flood a screen reader.
    <div aria-live={isPlaying ? "off" : "polite"} className="min-h-17 text-sm leading-relaxed">
      <span className="font-semibold text-highlight">{step?.operation ?? "Nothing to run"}. </span>
      {step?.explanation ?? "Add a vertex to the canvas, or reset to the example graph."}
    </div>
  );
}
