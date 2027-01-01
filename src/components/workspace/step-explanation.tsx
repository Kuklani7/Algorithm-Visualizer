"use client";

import { useWorkspaceStore } from "@/store/workspace-store";

export function StepExplanation() {
  const step = useWorkspaceStore((s) => s.step);
  const isPlaying = useWorkspaceStore((s) => s.playback.isPlaying);
  return (
    // Announced while stepping manually; continuous playback would flood a screen reader.
    <div
      aria-live={isPlaying ? "off" : "polite"}
      className="min-h-17 space-y-1.5 text-sm leading-relaxed"
    >
      <p>
        <span className="font-semibold text-highlight">{step?.op ?? "Nothing to run"}. </span>
        {step?.text ??
          "The current input cannot be run. The message above the visualization says why."}
      </p>
      {step?.formula && (
        <p className="w-fit max-w-full overflow-x-auto rounded bg-raised px-2 py-1 font-mono text-[0.8rem] whitespace-pre-wrap">
          {step.formula}
        </p>
      )}
      {step?.result && (
        <p
          data-result
          className="rounded-md border border-primary/50 bg-primary/10 px-2.5 py-1.5 font-medium"
        >
          <span className="text-muted">Result: </span>
          {step.result}
        </p>
      )}
    </div>
  );
}
