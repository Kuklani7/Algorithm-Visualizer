"use client";

import { GraphFigure } from "@/components/inputs/input-editor";
import { ViewRenderer } from "@/components/visualization/view-renderer";
import type { Figure } from "@/learning/question";
import { cx } from "@/utils/format";

/** Draws the views of a question or an exercise. */
export function FigureViews({
  figure: { views, graph, isWeighted = false, showsSource = false, showsTarget = false },
  onVertex,
}: {
  figure: Figure;
  onVertex?: (id: string) => void;
}) {
  return views.map((view) => (
    <figure
      key={view.title}
      className={cx(
        "flex max-w-full min-w-0 flex-col items-center gap-2",
        (view.kind === "timeline" || view.kind === "graph") && "w-full",
      )}
    >
      {view.kind !== "graph" && (
        <figcaption className="text-xs font-semibold">{view.title}</figcaption>
      )}
      {view.kind === "graph" && graph ? (
        <GraphFigure
          input={graph}
          view={view}
          field={{ weighted: isWeighted, needsSource: showsSource, needsTarget: showsTarget }}
          className="max-h-96 min-h-52"
          {...(onVertex && { onVertex })}
        />
      ) : (
        <ViewRenderer view={view} />
      )}
    </figure>
  ));
}

export const STAGE =
  "flex min-h-56 flex-wrap content-center items-center justify-center gap-x-8 gap-y-4 overflow-x-auto bg-bg bg-grid p-3";
