"use client";

import type { ReactNode } from "react";
import { selectStep, usePlaygroundStore } from "@/store/playground-store";
import type { ExecutionStep } from "@/types/execution";
import type { VertexId } from "@/types/graph";
import { StructureView } from "./structure-view";

export function StatePanel() {
  const step = usePlaygroundStore(selectStep);
  if (!step) {
    return (
      <p className="px-4 py-3 text-sm text-muted">
        The graph is empty. Add a vertex to start an execution.
      </p>
    );
  }
  const { structure } = step;
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 px-4 py-3 sm:grid-cols-2 xl:h-28 xl:grid-cols-[1.9fr_1.3fr_1.3fr_1fr] xl:overflow-y-auto">
      <Section
        title={structure.name}
        hint={structure.kind === "queue" ? "front → back" : "bottom → top"}
      >
        <StructureView structure={structure} />
      </Section>
      <Section title="Traversal order">
        <VertexChips ids={step.traversalOrder} step={step} />
      </Section>
      <Section title="Visited vertices">
        <VertexChips ids={step.visited} step={step} />
      </Section>
      <Section title="Variables">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.8rem]">
          <li>
            <span className="text-muted">current</span> {step.current ?? "–"}
          </li>
          {step.variables.map(({ name, value }) => (
            <li key={name}>
              <span className="text-muted">{name}</span> {value}
            </li>
          ))}
        </ul>
      </Section>
    </dl>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="mb-1.5 text-xs font-semibold">
        {title}
        {hint && <span className="ml-2 font-normal text-muted">{hint}</span>}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

function VertexChips({ ids, step }: { ids: readonly VertexId[]; step: ExecutionStep }) {
  if (ids.length === 0) return <p className="text-sm text-muted">None yet</p>;
  return (
    <ol className="flex flex-wrap gap-1">
      {ids.map((id) => (
        <li
          key={id}
          className={`vertex-${step.vertexStatus[id]} flex size-6 items-center justify-center rounded-full border text-xs font-semibold`}
          style={{
            background: "var(--v-fill)",
            borderColor: "var(--v-stroke)",
            color: "var(--v-text)",
          }}
        >
          {id}
        </li>
      ))}
    </ol>
  );
}
