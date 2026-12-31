"use client";

import { IconButton } from "@/components/ui/icon-button";
import { usePlaygroundStore } from "@/store/playground-store";
import { EDITOR_MODES } from "./editor-modes";

export function ModeToolbar() {
  const mode = usePlaygroundStore((s) => s.mode);
  const setMode = usePlaygroundStore((s) => s.setMode);
  return (
    <div
      role="group"
      aria-label="Editing mode"
      className="absolute top-3 left-3 flex flex-col gap-1 rounded-xl border bg-surface/95 p-1 shadow-sm"
    >
      {EDITOR_MODES.map(({ id, label, icon }) => (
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
