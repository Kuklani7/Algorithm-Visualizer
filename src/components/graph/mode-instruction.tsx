"use client";

import { usePlaygroundStore } from "@/store/playground-store";
import { EDITOR_MODES } from "./editor-modes";

export function ModeInstruction() {
  const mode = usePlaygroundStore((s) => s.mode);
  const edgeSource = usePlaygroundStore((s) => s.edgeSource);
  const selection = usePlaygroundStore((s) => s.selection);
  const notice = usePlaygroundStore((s) => s.notice);
  const definition = EDITOR_MODES.find((m) => m.id === mode);

  let instruction = definition?.instruction;
  if (edgeSource) instruction = `Click a vertex to connect it to ${edgeSource}. Escape cancels.`;
  if (selection) {
    const name = selection.kind === "vertex" ? `Vertex ${selection.id}` : "Edge";
    instruction = `${name} selected. Press Delete to remove it.`;
  }

  return (
    <div className="pointer-events-none absolute top-3 right-3 left-16 flex justify-center">
      <p
        role="status"
        className="rounded-lg border bg-surface/95 px-3 py-1.5 text-center text-[0.8rem] shadow-sm"
      >
        <span className="font-semibold">{definition?.label}. </span>
        {notice && <span className="font-medium text-highlight">{notice} </span>}
        <span className="text-muted">{instruction}</span>
      </p>
    </div>
  );
}
