import type { AlgorithmId } from "@/types/algorithm";
import { ARRAYS } from "./arrays";
import { GRAPHS } from "./graphs";
import { NETWORKS_AND_STRINGS } from "./networks-and-strings";
import { OPTIMIZATION } from "./optimization";
import { STRUCTURES } from "./structures";
import { TABLES_AND_TREES } from "./tables-and-trees";
import type { AlgorithmContent } from "./types";

/** Only imported by server components. The type requires text for every algorithm. */
export const ALGORITHM_CONTENT: Readonly<Record<AlgorithmId, AlgorithmContent>> = {
  ...GRAPHS,
  ...ARRAYS,
  ...OPTIMIZATION,
  ...STRUCTURES,
  ...NETWORKS_AND_STRINGS,
  ...TABLES_AND_TREES,
};
