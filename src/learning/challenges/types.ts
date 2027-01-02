import type { AlgorithmId } from "@/algorithms/catalog";
import type { Difficulty } from "@/types/algorithm";
import type { View } from "@/types/view";
import type { Area } from "../areas";
import {
  readInteger,
  readList,
  type AnswerKind,
  type Figure,
  type Hints,
  type Option,
} from "../question";

export interface Check {
  readonly isCorrect: boolean;
  readonly message: string;
}

/** A challenge with concrete data. The same seed always gives the same one. */
export interface Instance extends Figure {
  readonly statement: string;
  readonly kind: AnswerKind;
  readonly options?: readonly Option[];
  /** How to write an answer that is typed. */
  readonly format?: string;
  /** Accepts every valid answer, not only the reference solution. */
  readonly check: (answer: string) => Check;
  readonly hints: Hints;
  readonly explanation: string;
  readonly solution: string;
}

export interface Challenge {
  readonly id: string;
  readonly title: string;
  readonly category: Area;
  readonly difficulty: Difficulty;
  readonly objective: string;
  readonly related: readonly [AlgorithmId, ...AlgorithmId[]];
  readonly create: (seed: number) => Instance;
}

export const right = (message: string): Check => ({ isCorrect: true, message });
export const wrong = (message: string): Check => ({ isCorrect: false, message });

/** One number is correct. `near` explains typical wrong numbers. */
export function numeric(
  correct: number,
  near: Readonly<Record<number, string>> = {},
): Pick<Instance, "kind" | "check" | "solution"> {
  return {
    kind: "number",
    solution: String(correct),
    check: (answer) => {
      const given = readInteger(answer);
      if (given === null) return wrong("Enter a whole number.");
      if (given === correct) return right(`${correct} is correct.`);
      return wrong(near[given] ?? `${given} is not correct.`);
    },
  };
}

/** One option is correct. */
export function choice(
  options: readonly (readonly [label: string, reply: string])[],
  correct: number,
): Pick<Instance, "kind" | "options" | "check" | "solution"> {
  return {
    kind: "multiple choice",
    options: options.map(([label], i) => ({ value: String(i), label })),
    solution: String(correct),
    check: (answer) => {
      const reply = options[Number(answer)]?.[1];
      if (answer === "" || reply === undefined) return wrong("Choose an answer.");
      return { isCorrect: Number(answer) === correct, message: reply };
    },
  };
}

/** A list of numbers that has to match exactly. Says where it first differs. */
export function numberList(
  correct: readonly number[],
): Pick<Instance, "kind" | "format" | "check" | "solution"> {
  return {
    kind: "text",
    format: "Numbers separated by commas or spaces",
    solution: correct.join(", "),
    check: (answer) => {
      const given = readNumbers(answer);
      if (!given) return wrong("Enter whole numbers, separated by commas or spaces.");
      if (given.length !== correct.length)
        return wrong(`The answer has ${correct.length} values. You entered ${given.length}.`);
      const at = given.findIndex((x, i) => x !== correct[i]);
      return at === -1
        ? right("Every value is correct.")
        : wrong(
            `The first difference is at position ${at + 1}: ${given[at]} is not correct there.`,
          );
    },
  };
}
export function readNumbers(text: string): number[] | null {
  const numbers = readList(text).map(readInteger);
  return numbers.length > 0 && numbers.every((n) => n !== null) ? numbers : null;
}

export const arrayFigure = (values: readonly (number | string)[], title = "Array"): View => ({
  kind: "array",
  title,
  slot: "stage",
  cells: values.map((value) => ({ value, tone: "idle" })),
});
export const tableFigure = (
  title: string,
  corner: string,
  columns: readonly string[],
  rows: readonly (readonly [string, readonly (string | number)[]])[],
): View => ({
  kind: "table",
  title,
  slot: "stage",
  corner,
  columns,
  rows: rows.map(([label, cells]) => ({
    label,
    cells: cells.map((value) => ({ value: String(value) })),
  })),
});
