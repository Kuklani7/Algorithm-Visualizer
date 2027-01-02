import type { Tone } from "@/types/view";

/** Read aloud for elements whose legend entry is not available, such as graph vertices. */
export const TONE_NAMES: Readonly<Record<Tone, string>> = {
  idle: "not visited",
  frontier: "discovered",
  current: "current",
  compare: "being examined",
  done: "finished",
  path: "part of the result",
  bad: "conflict",
  off: "excluded",
  red: "red node",
  black: "black node",
  g0: "group 1",
  g1: "group 2",
  g2: "group 3",
  g3: "group 4",
  g4: "group 5",
  g5: "group 6",
  g6: "group 7",
  g7: "group 8",
};
