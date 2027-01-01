"use client";

import { TriangleAlert } from "lucide-react";
import { getEntry, shortNameOf } from "@/algorithms/catalog";
import { Button } from "@/components/ui/button";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";

/** Why the input cannot be run, and what can be done about it. Nothing changes until a button is pressed. */
export function IssueBanner({ onOpen }: { onOpen: (id: AlgorithmId) => void }) {
  const issue = useWorkspaceStore((s) => s.issue);
  const { setValues, resetValues } = useWorkspaceStore.getState();
  if (!issue) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-highlight/50 bg-highlight/10 px-4 py-2.5 text-sm"
    >
      <TriangleAlert className="size-4.5 shrink-0 text-highlight" aria-hidden="true" />
      <p className="min-w-60 flex-1 leading-relaxed">{issue.message}</p>
      <div className="flex flex-wrap gap-2">
        {issue.fixes?.map((fix) => (
          <Button key={fix.label} variant="primary" onClick={() => setValues(fix.patch)}>
            {fix.label}
          </Button>
        ))}
        {issue.suggestions?.map((id) => (
          <Button key={id} onClick={() => onOpen(id)}>
            Use {shortNameOf(getEntry(id))}
          </Button>
        ))}
        <Button variant="ghost" onClick={resetValues}>
          Reset to example
        </Button>
      </div>
    </div>
  );
}
