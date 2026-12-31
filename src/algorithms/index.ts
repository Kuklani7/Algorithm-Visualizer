import type { AlgorithmDefinition, AlgorithmId } from "@/types/algorithm";
import { bfs } from "./graph/bfs";
import { dfs } from "./graph/dfs";

/** Adding an algorithm here makes it available throughout the application. */
export const ALGORITHMS: Readonly<Record<AlgorithmId, AlgorithmDefinition>> = { bfs, dfs };

export const ALGORITHM_LIST: readonly AlgorithmDefinition[] = Object.values(ALGORITHMS);

export function isAlgorithmId(value: unknown): value is AlgorithmId {
  return typeof value === "string" && Object.hasOwn(ALGORITHMS, value);
}
