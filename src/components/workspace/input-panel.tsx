"use client";

import dynamic from "next/dynamic";
import { Redo2, RotateCcw, Undo2 } from "lucide-react";
import { FieldEditor } from "@/components/inputs/field-editor";
import { OperationsPanel } from "@/components/inputs/operations-panel";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { GraphInput } from "@/types/graph";
import type { Operation } from "@/types/input";

const GraphPanel = dynamic(() =>
  import("@/components/inputs/graph-panel").then((m) => m.GraphPanel),
);

export function InputPanel() {
  const algorithm = useWorkspaceStore((s) => s.module);
  const values = useWorkspaceStore((s) => s.values);
  const canUndo = useWorkspaceStore((s) => s.past.length > 0);
  const canRedo = useWorkspaceStore((s) => s.future.length > 0);
  const { setValues, resetValues, undo, redo } = useWorkspaceStore.getState();
  if (!algorithm) return null;
  return (
    <div className="space-y-4 p-3">
      <div className="flex items-center gap-1">
        <h2 className="mr-auto text-sm font-semibold">Input</h2>
        <IconButton
          icon={Undo2}
          label="Undo"
          hint="Undo (Ctrl+Z)"
          disabled={!canUndo}
          onClick={undo}
          tooltip={{ side: "bottom" }}
        />
        <IconButton
          icon={Redo2}
          label="Redo"
          hint="Redo (Ctrl+Y)"
          disabled={!canRedo}
          onClick={redo}
          tooltip={{ side: "bottom", align: "end" }}
        />
      </div>
      {Object.entries(algorithm.fields).map(([key, field]) => {
        const value = values[key] ?? field.default;
        if (field.type === "graph")
          return <GraphPanel key={key} field={field} input={value as GraphInput} />;
        if (field.type === "operations")
          return <OperationsPanel key={key} field={field} log={value as readonly Operation[]} />;
        return (
          <FieldEditor
            key={key}
            field={field}
            value={value}
            values={values}
            onChange={(next) => setValues({ [key]: next })}
          />
        );
      })}
      <Button icon={RotateCcw} onClick={resetValues} className="w-full">
        Reset to example
      </Button>
    </div>
  );
}
