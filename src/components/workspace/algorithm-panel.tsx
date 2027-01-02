"use client";

import Link from "next/link";
import type { CatalogEntry } from "@/algorithms/catalog";
import { shortNameOf } from "@/algorithms/catalog";
import { CopyButton } from "@/components/ui/copy-button";
import { Section } from "@/components/ui/section";
import { Pseudocode } from "@/components/visualization/pseudocode";
import { useSettings } from "@/store/settings-store";
import { useWorkspaceStore } from "@/store/workspace-store";
import { HistoryList } from "./history-list";
import { StepDetails } from "./step-details";
import { StepExplanation } from "./step-explanation";

export function AlgorithmPanel({ entry, showLink }: { entry: CatalogEntry; showLink: boolean }) {
  const algorithm = useWorkspaceStore((s) => s.module);
  const { pseudocode } = useSettings();
  const lines = useWorkspaceStore((s) => s.step?.lines);
  return (
    <div>
      <div className="border-b px-4 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-base font-semibold">{entry.name}</h2>
          {showLink && (
            <Link
              href={entry.href}
              className="rounded text-sm font-medium text-secondary hover:underline"
            >
              Learn {shortNameOf(entry)}
            </Link>
          )}
        </div>
        <dl className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1.5">
            <dt className="text-muted">Time</dt>
            <dd className="font-mono">{entry.time}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-muted">Space</dt>
            <dd className="font-mono">{entry.space}</dd>
          </div>
        </dl>
      </div>
      <Section title="Current operation">
        <StepExplanation />
      </Section>
      <Section title="Explain this step" defaultOpen={false}>
        <StepDetails />
      </Section>
      {algorithm && (
        <Section title="Pseudocode" key={String(pseudocode)} defaultOpen={pseudocode}>
          <div className="relative -mx-4">
            <div className="absolute -top-0.5 right-1 z-10">
              <CopyButton label="pseudocode" text={algorithm.pseudocode.join("\n")} />
            </div>
            <Pseudocode code={algorithm.pseudocode} activeLines={lines} />
          </div>
        </Section>
      )}
      {algorithm?.facts && (
        <Section title="Definitions">
          <dl className="space-y-2 text-sm leading-relaxed">
            {algorithm.facts.map(([term, text]) => (
              <div key={term}>
                <dt className="font-medium">{term}</dt>
                <dd className="whitespace-pre-line text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      <Section title="Execution history">
        <HistoryList />
      </Section>
    </div>
  );
}
