import type { AlgorithmId } from "@/types/algorithm";
import { ARRAYS } from "./arrays";
import { GRAPHS } from "./graphs";
import { OPTIMIZATION } from "./optimization";
import { STRUCTURES } from "./structures";
import type { AlgorithmContent } from "./types";

/** Only imported by server components. The type requires text for every algorithm. */
export const ALGORITHM_CONTENT: Readonly<Record<AlgorithmId, AlgorithmContent>> = {
  ...GRAPHS,
  ...ARRAYS,
  ...OPTIMIZATION,
  ...STRUCTURES,
};
