import { ARRAY_CHALLENGES } from "./arrays";
import { GRAPH_CHALLENGES } from "./graphs";
import { NETWORK_CHALLENGES } from "./networks";
import { OPTIMIZATION_CHALLENGES } from "./optimization";
import { STRUCTURE_CHALLENGES } from "./structures";
import { THEORY_CHALLENGES } from "./theory";

export const CHALLENGES = [
  ...GRAPH_CHALLENGES,
  ...ARRAY_CHALLENGES,
  ...OPTIMIZATION_CHALLENGES,
  ...NETWORK_CHALLENGES,
  ...STRUCTURE_CHALLENGES,
  ...THEORY_CHALLENGES,
];
export const getChallenge = (id: string | null) => CHALLENGES.find((c) => c.id === id);
export type { Challenge, Instance } from "./types";
