/** Building blocks shared by predictions, manual exercises and challenges. */
import type { GraphInput } from "@/types/graph";
import type { View } from "@/types/view";

export type AnswerKind =
  | "multiple choice"
  | "true or false"
  | "number"
  | "vertex"
  | "edge"
  | "array element"
  | "table cell"
  | "text";

export interface Option {
  readonly value: string;
  readonly label: string;
}

/** The concept, then the relevant state, then the next operation. Never the full solution. */
export type Hints = readonly [concept: string, state: string, operation: string];
export const HINT_LEVELS = ["Concept", "What to look at", "What to do"] as const;

/** Something to look at: views, and the graph that graph views refer to. */
export interface Figure {
  readonly views: readonly View[];
  readonly graph?: GraphInput;
  readonly isWeighted?: boolean;
  readonly showsSource?: boolean;
  readonly showsTarget?: boolean;
}

export const options = (values: readonly (string | number)[]): Option[] =>
  values.map((v) => ({ value: String(v), label: String(v) }));

export const YES_NO: readonly Option[] = [
  { value: "true", label: "True" },
  { value: "false", label: "False" },
];

/** "07" and " 7 " mean 7. Returns null for anything that is not a whole number. */
export function readInteger(text: string): number | null {
  const trimmed = text.trim().replace("−", "-");
  return /^-?\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

/** Splits "A, B C" or "A → B → C" into its parts. */
export const readList = (text: string): string[] =>
  text
    .trim()
    .split(/\s*(?:->|→|[,;\s])\s*/)
    .filter(Boolean);
