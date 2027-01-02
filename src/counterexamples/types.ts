import type { AlgorithmId } from "@/algorithms/catalog";
import type { AlgorithmModule } from "@/types/algorithm";
import type { Fields, Values } from "@/types/input";

/** A strategy that looks reasonable and fails on some inputs. */
export interface FlawedStrategy {
  readonly id: string;
  readonly name: string;
  readonly module: AlgorithmModule;
  readonly fixed?: Values;
  /** The idea behind it, as someone would propose it. */
  readonly idea: string;
  /** What the strategy silently assumes and the input does not satisfy. */
  readonly assumption: string;
  /** Where the strategy can still be used. */
  readonly conclusion: string;
  readonly time: string;
  readonly space: string;
}

export interface Verdict {
  readonly flawed: string;
  readonly reference: string;
  /** How far apart the two are in terms of the objective. */
  readonly difference: string;
  /**
   * The first point after which the strategy can no longer reach the right answer. This is
   * a statement about the input, not just the first place where two traces look different.
   */
  readonly decision: { readonly step: number; readonly text: string };
}

export interface CounterexampleProblem {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  /** `performance` counterexamples give the right answer too slowly. */
  readonly kind: "wrong answer" | "performance";
  readonly question: string;
  readonly fields: Fields;
  readonly strategies: readonly FlawedStrategy[];
  readonly reference: {
    readonly name: string;
    readonly entry: AlgorithmId;
    readonly module: AlgorithmModule;
    readonly fixed?: Values;
    readonly why: string;
  };
  readonly examples: readonly {
    readonly strategies?: readonly string[];
    readonly values: Values;
  }[];
  readonly size: { readonly max: number; readonly label: string };
  /** Small inputs in a fixed order, smallest first. */
  enumerate(maxSize: number, strategy: string): Iterable<Values>;
  random(random: () => number, maxSize: number): Values;
  /**
   * Size and then the sum of all numbers. An input is simpler when this is smaller, compared
   * from left to right. Shrinking only accepts simpler inputs, so it always ends.
   */
  measure(values: Values): readonly [number, number];
  /** Simpler inputs to try, the boldest first. They may be invalid. */
  shrink(values: Values): Iterable<Values>;
  /** Extra conditions for a fair test, besides the checks of the two algorithms. */
  isFair?(values: Values): boolean;
  /** Null when the strategy does well on this input. Only called with valid input. */
  judge(strategy: string, values: Values): Verdict | null;
  describe(values: Values): string;
}
