"use client";

import { GraphFigure } from "@/components/inputs/input-editor";
import type { AlgorithmModule } from "@/types/algorithm";
import type { GraphInput } from "@/types/graph";
import type { GridInput, Values } from "@/types/input";
import type { Step } from "@/types/step";
import type { View } from "@/types/view";
import { cx } from "@/utils/format";
import { GridView } from "./grid-view";
import { ViewRenderer } from "./view-renderer";

interface StepViewsProps {
  module: AlgorithmModule;
  values: Values;
  step: Step;
  /** Which of the step's views to draw. Everything by default. */
  slot?: "stage" | "panel";
}

/** Draws the views of a step without any way to edit the input. */
export function StepViews({ module, values, step, slot }: StepViewsProps) {
  const graph = Object.entries(module.fields).find(([, f]) => f.type === "graph");
  const grid = Object.entries(module.fields).find(([, f]) => f.type === "grid");
  const draw = (view: View) => {
    if (view.kind === "graph")
      return graph?.[1].type === "graph" ? (
        <GraphFigure
          input={values[graph[0]] as GraphInput}
          view={view}
          field={graph[1]}
          className="max-h-96 min-h-52"
        />
      ) : null;
    if (view.kind === "grid")
      return <GridView view={view} marks={grid ? (values[grid[0]] as GridInput) : undefined} />;
    return <ViewRenderer view={view} />;
  };
  return step.views
    .filter((v) => !slot || (v.slot === "stage") === (slot === "stage"))
    .map((view) => (
      <figure
        key={view.title}
        className={cx(
          "flex max-w-full min-w-0 flex-col items-center gap-2",
          (view.kind === "timeline" || view.kind === "graph" || view.kind === "grid") && "w-full",
        )}
      >
        {view.kind !== "graph" && (
          <figcaption className="text-xs font-semibold">{view.title}</figcaption>
        )}
        {draw(view)}
      </figure>
    ));
}
