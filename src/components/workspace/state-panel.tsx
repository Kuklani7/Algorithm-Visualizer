"use client";

import type { ReactNode } from "react";
import { ViewRenderer } from "@/components/visualization/view-renderer";
import { useWorkspaceStore } from "@/store/workspace-store";

/** Everything the step reports besides the main visualization. */
export function StatePanel() {
  const step = useWorkspaceStore((s) => s.step);
  if (!step)
    return (
      <p className="px-4 py-3 text-sm text-muted">
        The state appears here while the algorithm runs.
      </p>
    );
  const views = step.views.filter((v) => v.slot !== "stage");
  const variables = [...Object.entries(step.vars ?? {}), ...Object.entries(step.counters ?? {})];
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3 px-4 py-3">
      {variables.length > 0 && (
        <Item title="Variables and counters">
          <ul className="flex max-w-sm flex-wrap gap-x-4 gap-y-1 font-mono text-[0.8rem]">
            {variables.map(([name, value]) => (
              <li key={name}>
                <span className="text-muted">{name}</span> {String(value)}
              </li>
            ))}
          </ul>
        </Item>
      )}
      {views.map((view) => (
        <Item
          key={view.title}
          title={view.title}
          hint={view.kind === "sequence" ? view.hint : undefined}
        >
          <ViewRenderer view={view} />
        </Item>
      ))}
    </dl>
  );
}

function Item({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="max-w-full min-w-28">
      <dt className="mb-1.5 text-xs font-semibold">
        {title}
        {hint && <span className="ml-2 font-normal text-muted">{hint}</span>}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
