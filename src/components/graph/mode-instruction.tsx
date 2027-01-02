"use client";

import { Trash2 } from "lucide-react";
import { DraftInput } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { GraphInput } from "@/types/graph";
import type { GraphField } from "@/types/input";
import { labelsOf, MAX_LABEL_LENGTH, MAX_WEIGHT } from "@/utils/graph";
import { EDITOR_MODES } from "./editor-modes";

/** Says what a click does, and becomes an editor while something is selected. */
export function ModeInstruction({
  input: { graph },
  field,
}: {
  input: GraphInput;
  field: GraphField;
}) {
  const mode = useWorkspaceStore((s) => s.mode);
  const edgeSource = useWorkspaceStore((s) => s.edgeSource);
  const selection = useWorkspaceStore((s) => s.selection);
  const notice = useWorkspaceStore((s) => s.notice);
  const { renameVertex, setWeight, setEndpoint, remove } = useWorkspaceStore.getState();
  const labels = labelsOf(graph);
  const definition = EDITOR_MODES.find((m) => m.id === mode);
  const vertex =
    selection?.kind === "vertex" ? graph.vertices.find((v) => v.id === selection.id) : undefined;
  const edge =
    selection?.kind === "edge" ? graph.edges.find((e) => e.id === selection.id) : undefined;

  return (
    <div className="canvas-tool pointer-events-none absolute top-2.5 right-3 left-16 flex justify-center">
      <div className="pointer-events-auto rounded-lg border bg-surface/95 px-3 py-1.5 text-center text-[0.8rem] shadow-sm">
        <p role="status" className={selection ? "sr-only" : undefined}>
          <span className="font-semibold">{definition?.label}. </span>
          {notice && <span className="font-medium text-highlight">{notice} </span>}
          <span className="text-muted">
            {edgeSource
              ? `Click a vertex to connect it to ${labels.get(edgeSource)}. Escape cancels.`
              : definition?.instruction}
          </span>
        </p>
        {vertex && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <label className="flex items-center gap-2">
              Vertex
              <DraftInput
                key={vertex.id}
                value={vertex.label}
                format={(v) => v}
                parse={(text) => text.trim()}
                maxLength={MAX_LABEL_LENGTH}
                commitOnBlur
                onCommit={(label) => renameVertex(vertex.id, label)}
                className="w-14"
              />
            </label>
            {field.needsSource && (
              <Button onClick={() => setEndpoint("source", vertex.id)}>Set as start</Button>
            )}
            {field.needsTarget && (
              <Button onClick={() => setEndpoint("target", vertex.id)}>Set as target</Button>
            )}
            <Button icon={Trash2} onClick={() => remove({ kind: "vertex", id: vertex.id })}>
              Delete
            </Button>
          </div>
        )}
        {edge && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span>
              Edge {labels.get(edge.source)} {graph.directed ? "→" : "–"} {labels.get(edge.target)}
            </span>
            {field.weighted && (
              <label className="flex items-center gap-2">
                weight
                <DraftInput
                  key={edge.id}
                  id="edge-weight"
                  type="number"
                  min={-MAX_WEIGHT}
                  max={MAX_WEIGHT}
                  value={edge.weight}
                  format={String}
                  parse={(text) => {
                    const n = Number(text);
                    return text.trim() !== "" && Number.isInteger(n) && Math.abs(n) <= MAX_WEIGHT
                      ? n
                      : undefined;
                  }}
                  onCommit={(weight) => setWeight(edge.id, weight)}
                  className="w-18"
                />
              </label>
            )}
            <Button icon={Trash2} onClick={() => remove({ kind: "edge", id: edge.id })}>
              Delete
            </Button>
          </div>
        )}
        {selection && notice && <p className="mt-1 font-medium text-highlight">{notice}</p>}
      </div>
    </div>
  );
}
