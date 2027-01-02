/** Playing a manual exercise: answers, undo, help and the score. Pure state transitions. */
import { readInteger } from "../question";
import type { Position } from "./types";

export interface LogEntry {
  readonly answer: string;
  readonly text: string;
  readonly by: "you" | "help";
}
export interface ManualState {
  /** All positions so far. The last one is the current one. */
  readonly path: readonly Position[];
  readonly log: readonly LogEntry[];
  readonly mistakes: number;
  readonly hints: number;
  /** Decisions with a mistake or a shown answer. Undo does not clear them. */
  readonly spoiled: ReadonlySet<number>;
  readonly wasRevealed: boolean;
  readonly feedback: { readonly isCorrect: boolean; readonly text: string } | null;
}

export const begin = (position: Position): ManualState => ({
  path: [position],
  log: [],
  mistakes: 0,
  hints: 0,
  spoiled: new Set(),
  wasRevealed: false,
  feedback: null,
});

export function currentPosition(state: ManualState): Position {
  const position = state.path.at(-1);
  if (!position) throw new Error("A manual run always has a position.");
  return position;
}
export const isFinished = (state: ManualState): boolean => currentPosition(state).result !== null;

export const labelOf = (position: Position, answer: string): string =>
  position.options?.find((o) => o.value === answer)?.label ?? answer;

export function answer(state: ManualState, text: string): ManualState {
  const position = currentPosition(state);
  if (position.accepts.length === 0) return state;
  const number = position.options ? null : readInteger(text);
  if (!position.options && number === null)
    return { ...state, feedback: { isCorrect: false, text: "Enter a whole number." } };
  const given = position.options ? text : String(number);
  if (position.accepts.includes(given)) return advance(state, given, "you");
  return {
    ...state,
    mistakes: state.mistakes + 1,
    spoiled: new Set([...state.spoiled, state.log.length]),
    feedback: { isCorrect: false, text: position.reject(given) },
  };
}

function advance(state: ManualState, given: string, by: LogEntry["by"]): ManualState {
  const position = currentPosition(state);
  const text = position.explain(given);
  return {
    ...state,
    path: [...state.path, position.next(given)],
    log: [...state.log, { answer: labelOf(position, given), text, by }],
    feedback: { isCorrect: true, text },
  };
}

export const undo = (state: ManualState): ManualState =>
  state.log.length === 0
    ? state
    : { ...state, path: state.path.slice(0, -1), log: state.log.slice(0, -1), feedback: null };

export const takeHint = (state: ManualState): ManualState => ({ ...state, hints: state.hints + 1 });

/** Makes the next valid decision for the user. */
export function showNext(state: ManualState): ManualState {
  const [valid] = currentPosition(state).accepts;
  if (valid === undefined) return state;
  const next = advance(state, valid, "help");
  return { ...next, spoiled: new Set([...state.spoiled, state.log.length]), wasRevealed: true };
}
export function solve(state: ManualState): ManualState {
  let current = state;
  while (!isFinished(current)) current = showNext(current);
  return { ...current, feedback: null };
}

/** Share of decisions that were right at the first attempt without being shown. */
export function score(state: ManualState): { readonly right: number; readonly total: number } {
  const total = state.log.length;
  const spoiled = [...state.spoiled].filter((i) => i < total).length;
  return { right: total - spoiled, total };
}
