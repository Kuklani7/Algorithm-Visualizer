"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { FEATURE_FLAGS } from "@/data/feature-flags";
import { explainStep } from "@/engine/explain";
import { useWorkspaceStore } from "@/store/workspace-store";

const Tutor = dynamic(() => import("./tutor").then((m) => m.Tutor));

/** Computed from the execution. No language model is involved. */
export function StepDetails() {
  const algorithm = useWorkspaceStore((s) => s.module);
  const history = useWorkspaceStore((s) => s.history);
  const index = useWorkspaceStore((s) => s.playback.index);
  const details = useMemo(
    () => algorithm && explainStep(algorithm, history, index),
    [algorithm, history, index],
  );
  if (!details) return <p className="text-sm text-muted">There is no step to explain.</p>;
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      <dl className="space-y-2.5">
        {details.lines.length > 0 && (
          <div>
            <dt className="font-medium">Running now</dt>
            {details.lines.map((line) => (
              <dd key={line} className="font-mono text-[0.8rem] break-words text-muted">
                {line}
              </dd>
            ))}
          </div>
        )}
        <div>
          <dt className="font-medium">Changed by this step</dt>
          {details.changes.length === 0 ? (
            <dd className="text-muted">No variable changed.</dd>
          ) : (
            details.changes.map((c) => (
              <dd key={c.name} className="break-words text-muted">
                <span className="text-fg">{c.name}</span>: {c.before} → {c.after}
              </dd>
            ))
          )}
        </div>
        <div>
          <dt className="font-medium">What follows</dt>
          <dd className="text-muted">{details.next ?? "Nothing. The algorithm has finished."}</dd>
        </div>
      </dl>
      {FEATURE_FLAGS.tutor && <Tutor />}
    </div>
  );
}
