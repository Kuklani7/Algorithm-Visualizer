import { Gauge, ListTree, StepForward, Waypoints, type LucideIcon } from "lucide-react";

export const FEATURES: readonly { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Waypoints,
    title: "Your Own Input",
    description:
      "Draw weighted graphs, type arrays and strings, build walls on a grid, edit schedules, or generate any of them from a seed.",
  },
  {
    icon: StepForward,
    title: "Step-by-Step Execution",
    description:
      "Play at five speeds, step one operation at a time, or jump to any point in the history. Going backward restores the exact earlier state.",
  },
  {
    icon: ListTree,
    title: "Live Algorithm State",
    description:
      "Queues, tables, recursion trees, variables and the active pseudocode line update together, with a sentence that explains each step.",
  },
  {
    icon: Gauge,
    title: "Explanations That Go Deeper",
    description:
      "Every algorithm comes with its complexity, a correctness argument, common mistakes, and reference code in Java, Python, C++ and TypeScript.",
  },
];
