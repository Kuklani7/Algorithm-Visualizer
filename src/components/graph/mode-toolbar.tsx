"use client";

import { IconButton } from "@/components/ui/icon-button";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { GraphField } from "@/types/input";
import { EDITOR_MODES } from "./editor-modes";

export function ModeToolbar({ field }: { field: GraphField }) {
  const mode = useWorkspaceStore((s) => s.mode);
  const setMode = useWorkspaceStore((s) => s.setMode);
  const modes = EDITOR_MODES.filter(
    ({ id }) =>
      (id !== "set-start" || field.needsSource) && (id !== "set-target" || field.needsTarget),
  );
  return (
    <div
      role="group"
      aria-label="Editing mode"
      className="canvas-tool absolute top-3 left-3 flex flex-col gap-1 rounded-xl border bg-surface/95 p-1 shadow-sm"
    >
      {modes.map(({ id, label, icon }) => (
        <IconButton
          key={id}
          icon={icon}
          label={label}
          active={mode === id}
          aria-pressed={mode === id}
          onClick={() => setMode(id)}
          tooltip={{ side: "right" }}
        />
      ))}
    </div>
  );
}
