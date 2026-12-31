import { Gauge, ListTree, StepForward, Waypoints, type LucideIcon } from "lucide-react";

export const FEATURES: readonly { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Waypoints,
    title: "Interactive Graph Construction",
    description:
      "Place vertices, connect them, drag them around and choose where the search starts. Graphs can be directed or undirected.",
  },
  {
    icon: StepForward,
    title: "Step-by-Step Execution",
    description:
      "Play at five speeds, step one operation at a time, or scrub the timeline. Going backward restores the exact earlier state.",
  },
  {
    icon: ListTree,
    title: "Live Algorithm State",
    description:
      "The queue or call stack, visited vertices, variables and active pseudocode line update together at every step.",
  },
  {
    icon: Gauge,
    title: "Algorithm Complexity Analysis",
    description:
      "Time and space bounds are shown with the assumptions behind them and an explanation of where each term comes from.",
  },
];
