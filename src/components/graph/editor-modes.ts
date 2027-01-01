import {
  CircleDot,
  Flag,
  Goal,
  MousePointer2,
  Spline,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { EditorMode } from "@/types/graph";

interface ModeDefinition {
  readonly id: EditorMode;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly instruction: string;
}

export const EDITOR_MODES: readonly ModeDefinition[] = [
  {
    id: "select",
    label: "Select and move",
    icon: MousePointer2,
    instruction: "Drag a vertex to move it. Select a vertex or an edge to edit it.",
  },
  {
    id: "add-vertex",
    label: "Add vertex",
    icon: CircleDot,
    instruction: "Click an empty spot to add a vertex.",
  },
  {
    id: "add-edge",
    label: "Add edge",
    icon: Spline,
    instruction: "Click the first vertex of the new edge.",
  },
  {
    id: "delete",
    label: "Delete",
    icon: Trash2,
    instruction: "Click a vertex or an edge to delete it.",
  },
  {
    id: "set-start",
    label: "Set start vertex",
    icon: Flag,
    instruction: "Click the vertex where the algorithm should start.",
  },
  {
    id: "set-target",
    label: "Set target vertex",
    icon: Goal,
    instruction: "Click the vertex the algorithm should reach.",
  },
];
