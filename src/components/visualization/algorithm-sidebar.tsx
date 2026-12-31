"use client";

import Link from "next/link";
import { ALGORITHMS } from "@/algorithms";
import { selectStep, usePlaygroundStore } from "@/store/playground-store";
import { Pseudocode } from "./pseudocode";
import { StepExplanation } from "./step-explanation";

export function AlgorithmSidebar() {
  const algorithm = ALGORITHMS[usePlaygroundStore((s) => s.algorithmId)];
  const step = usePlaygroundStore(selectStep);
  return (
    <div className="divide-y divide-line">
      <section className="px-4 py-3">
        <h2 className="text-base font-semibold">{algorithm.name}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{algorithm.description}</p>
        <dl className="mt-3 flex gap-8 text-sm">
          <div>
            <dt className="text-xs text-muted">Time</dt>
            <dd className="font-mono font-medium">{algorithm.timeComplexity}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Auxiliary space</dt>
            <dd className="font-mono font-medium">{algorithm.spaceComplexity}</dd>
          </div>
        </dl>
      </section>
      {/* Below the lg breakpoint the explanation sits next to the playback controls. */}
      <section className="px-4 py-2.5 max-lg:hidden">
        <h3 className="mb-1 text-xs font-semibold">Current operation</h3>
        <StepExplanation />
      </section>
      <Pseudocode code={algorithm.pseudocode} activeLines={step?.lines} />
      <section className="p-4 text-xs leading-relaxed text-muted">
        <p>{algorithm.complexityNote}</p>
        <Link
          href={`/algorithms#${algorithm.id}`}
          className="mt-2 inline-block rounded font-medium text-secondary hover:underline"
        >
          Read more about {algorithm.shortName}
        </Link>
      </section>
    </div>
  );
}
