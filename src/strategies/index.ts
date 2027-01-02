/**
 * Strategies that fail on some inputs. They exist to be compared with correct algorithms and
 * are never part of the catalog, so the playground cannot present them as solutions.
 */
import { binarySearch } from "@/algorithms/searching";
import { createCaching } from "@/algorithms/greedy/offline-caching";
import { dijkstra } from "@/algorithms/graph/dijkstra";
import { sourceIssue } from "@/algorithms/graph/traversal";
import type { AlgorithmModule } from "@/types/algorithm";
import type { GraphInput } from "@/types/graph";
import type { Fields } from "@/types/input";
import type { StepInput } from "@/types/step";

export * from "./greedy-choices";
export * from "./fewest-edges";

/** Runs an algorithm outside its preconditions and rewrites the claims that no longer hold. */
function withoutPrecondition<F extends Fields, O>(
  module: AlgorithmModule<F, O>,
  rewrite: (step: StepInput) => StepInput,
): AlgorithmModule<F, O> {
  return {
    ...module,
    run: (values, recorder) =>
      module.run(values, { step: (build) => recorder.step(() => rewrite(build())) }),
  };
}

/** Dijkstra's algorithm exactly as it is, but allowed to run with negative edges. */
export const labelSetting = {
  ...withoutPrecondition(dijkstra, (step) => {
    if (step.op === "Extract minimum")
      return {
        ...step,
        text: step.text.replace(
          "No path through a farther vertex could be shorter, so it is final.",
          "It is made final, as if no later path could be cheaper.",
        ),
      };
    return step.op === "Finished"
      ? { ...step, text: "These are the distances at the moment each vertex was made final." }
      : step;
  }),
  check: ({ graph }: { graph: GraphInput }) => sourceIssue(graph),
};

/** Binary search exactly as it is, but allowed to run on any array. */
export const unsortedBinarySearch = {
  ...withoutPrecondition(binarySearch, (step) => step),
  check: () => null,
};

export const fifoCaching = createCaching({
  pseudocode: [
    "FIFO(requests, k)",
    "  for each request r, in order",
    "    if r is in the cache: hit",
    "    else miss:",
    "      if the cache is full",
    "        evict the item that was",
    "          loaded first",
    "      load r into the cache",
  ],
  evict: ({ slots, loaded }) => ({
    slot: slots.reduce((best, _, s) => ((loaded[s] ?? 0) < (loaded[best] ?? 0) ? s : best), 0),
    reason: "it has been in the cache the longest",
  }),
  conclusion: "First in, first out looks only at when items were loaded.",
});

export const lruCaching = createCaching({
  pseudocode: [
    "LRU(requests, k)",
    "  for each request r, in order",
    "    if r is in the cache: hit",
    "    else miss:",
    "      if the cache is full",
    "        evict the item whose last",
    "          use is the longest ago",
    "      load r into the cache",
  ],
  evict: ({ slots, used }) => ({
    slot: slots.reduce((best, _, s) => ((used[s] ?? 0) < (used[best] ?? 0) ? s : best), 0),
    reason: "its last use is the longest ago",
  }),
  conclusion: "Least recently used looks only at the past, which is all an online policy can do.",
});
