import type { AlgorithmId } from "@/algorithms/catalog";

/** Everything a core can count. Only the keys a family lists as metrics are reported. */
export const OPS = {
  comparisons: "Comparisons",
  swaps: "Swaps",
  writes: "Writes",
  depth: "Recursion depth",
  edges: "Edge examinations",
  visits: "Vertices processed",
  updates: "Successful relaxations",
  pushes: "Queue insertions",
  peak: "Largest queue or stack",
  cells: "Table cells computed",
  calls: "Function calls",
  hits: "Cache hits",
  memory: "Auxiliary cells",
  links: "Parent links followed",
} as const;
export type OpKey = keyof typeof OPS;
export type Ops = Record<OpKey, number>;

export function createOps(): Ops {
  return {
    comparisons: 0,
    swaps: 0,
    writes: 0,
    depth: 0,
    edges: 0,
    visits: 0,
    updates: 0,
    pushes: 0,
    peak: 0,
    cells: 0,
    calls: 0,
    hits: 0,
    memory: 0,
    links: 0,
  };
}

/** What kind of data to generate. Unused parts are ignored by a family. */
export interface DatasetOptions {
  /** One of the family's distributions. */
  readonly distribution: string;
  /** Share of all possible edges, from 0 to 1. Graphs only. */
  readonly density: number;
  readonly seed: number;
}

/** Numbers that describe the size of a dataset, e.g. V and E. */
export type Dimensions = Readonly<Record<string, number>>;

/**
 * An algorithm without visualization. `run` may change its input. With `ops` it counts its
 * operations; with null it only does the work, which is what gets timed.
 */
export interface Core<D> {
  readonly id: string;
  readonly name: string;
  readonly entry?: AlgorithmId;
  /** Theoretical time in the worst case. */
  readonly time: string;
  readonly space: string;
  /** Leading term for this kind of data, used for the workload estimate and the overlay. */
  readonly growth: (d: Dimensions, distribution: string) => number;
  /** That term as text. */
  readonly growthLabel: (distribution: string) => string;
  readonly maxSize?: number;
  /** Distributions this algorithm cannot handle, with the reason. */
  readonly unsupported?: Readonly<Record<string, string>>;
  run(data: D, ops: Ops | null): unknown;
}

export interface Family<D = unknown> {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly sizeName: string;
  /** Limits of the size a user can choose. */
  readonly size: { readonly min: number; readonly max: number };
  readonly quick: { readonly from: number; readonly to: number };
  readonly distributions: readonly {
    readonly id: string;
    readonly label: string;
    readonly help: string;
  }[];
  readonly hasDensity?: boolean;
  readonly metrics: readonly OpKey[];
  readonly cores: readonly Core<D>[];
  generate(size: number, options: DatasetOptions): D;
  copy(data: D): D;
  dimensions(data: D): Dimensions;
  /** Dimensions before the data exists, for the estimate. */
  expect(size: number, options: DatasetOptions): Dimensions;
  /**
   * Describes an answer so that algorithms can be checked against each other: the texts must
   * match. Starts with "wrong" when the data alone shows that the answer is not right.
   */
  digest(output: unknown, data: D, core: string): string;
  preview(data: D): string;
  readonly note?: string;
}

/** Hides the data type so that families can be listed together. */
export function defineFamily<D>(family: Family<D>): Family {
  return family;
}
