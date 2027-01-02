"use client";

import dynamic from "next/dynamic";
import { editGrid, useGridTool } from "@/components/inputs/grid-tools";
import { Legend } from "@/components/visualization/legend";
import { ViewRenderer } from "@/components/visualization/view-renderer";
import { cx } from "@/utils/format";
import { graphEntry, selectGraph, useWorkspaceStore } from "@/store/workspace-store";
import type { GridInput } from "@/types/input";
import type { GridView as GridViewData, View } from "@/types/view";

const GraphCanvas = dynamic(() =>
  import("@/components/graph/graph-canvas").then((m) => m.GraphCanvas),
);
const GridView = dynamic(() =>
  import("@/components/visualization/grid-view").then((m) => m.GridView),
);

/** The main visualization of a step. Graphs and grids are edited right where they are drawn. */
export function Stage() {
  const algorithm = useWorkspaceStore((s) => s.module);
  const values = useWorkspaceStore((s) => s.values);
  const step = useWorkspaceStore((s) => s.step);
  if (!algorithm) return null;

  const views = step?.views.filter((v) => v.slot === "stage") ?? [];
  const graph = selectGraph({ module: algorithm, values });
  const field = graphEntry(algorithm)?.[1];
  const others = views.filter((v) => v.kind !== "graph");

  return (
    <div className="flex h-full min-h-0 flex-col">
      {graph && field ? (
        <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
          <div className="min-h-0 min-w-0 flex-1">
            <GraphCanvas
              input={graph}
              field={field}
              view={views.find((v) => v.kind === "graph") ?? null}
            />
          </div>
          {others.length > 0 && (
            <div className="stage-views max-h-1/2 shrink-0 overflow-auto border-t p-3 xl:max-h-none xl:max-w-1/2 xl:border-t-0 xl:border-l">
              <Views views={others} />
            </div>
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto bg-bg bg-grid p-4">
          <div className="stage-views flex min-h-full flex-wrap content-center items-center justify-center gap-x-10 gap-y-5">
            <Views views={others} />
            <EditableGrid view={views.find((v) => v.kind === "grid")} />
          </div>
        </div>
      )}
      <div className="shrink-0 border-t bg-surface px-3 py-1.5">
        <Legend entries={algorithm.legend} />
      </div>
    </div>
  );
}

function Views({ views }: { views: readonly View[] }) {
  return views
    .filter((v) => v.kind !== "grid")
    .map((view) => (
      <section
        key={view.title}
        className={cx(
          "flex max-w-full min-w-0 flex-col items-center gap-2",
          view.kind === "timeline" && "w-full",
        )}
      >
        <h2 className="text-sm font-semibold">{view.title}</h2>
        <ViewRenderer view={view} />
      </section>
    ));
}

/** Shows the grid even while no step is available, so that it can still be repaired. */
function EditableGrid({ view }: { view: GridViewData | undefined }) {
  const algorithm = useWorkspaceStore((s) => s.module);
  const values = useWorkspaceStore((s) => s.values);
  const setValues = useWorkspaceStore((s) => s.setValues);
  const tool = useGridTool((s) => s.tool);
  const entry = Object.entries(algorithm?.fields ?? {}).find(([, field]) => field.type === "grid");
  if (!entry || entry[1].type !== "grid") return view ? <GridView view={view} /> : null;

  const [key, field] = entry;
  const grid = values[key] as GridInput;
  const active = field.endpoints ? tool : "wall";
  const shown = view ?? {
    kind: "grid" as const,
    title: field.label,
    cells: grid.walls.map((row) => row.map(() => ({ tone: "idle" as const }))),
  };
  return (
    <GridView
      view={shown}
      marks={grid}
      editLabel={
        active === "wall"
          ? "Toggle wall"
          : active === "start"
            ? "Move start here"
            : "Move target here"
      }
      onEdit={(r, c) => {
        const next = editGrid(grid, active, r, c);
        if (next !== grid) setValues({ [key]: next });
      }}
    />
  );
}
