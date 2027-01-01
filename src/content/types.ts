/** Written explanation of an algorithm. Rendered on the server, never sent as JavaScript. */
export interface AlgorithmContent {
  readonly problem: string;
  readonly intuition: string;
  /** What the input must look like and how it is given. */
  readonly input: string;
  readonly strategy: string;
  /** A small run by hand. */
  readonly example: readonly string[];
  readonly time: string;
  readonly space: string;
  /** Why it works: invariants, exchange arguments, optimal substructure and similar. */
  readonly correctness: readonly (readonly [title: string, text: string])[];
  readonly mistakes: readonly string[];
  readonly edgeCases: readonly string[];
  readonly applications: readonly string[];
  /** Costs per operation, for data structures. */
  readonly operations?: readonly (readonly [operation: string, average: string, worst: string])[];
}
