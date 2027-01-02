/** State of a room on both sides, as pure functions. */
import type { ExecutionHistory } from "@/engine/history";
import { createRandom, shuffle } from "@/utils/random";
import { ROOM, type RoomMessage, type RoomQuestion, type RoomState } from "./protocol";

export interface Participant {
  readonly name: string;
  readonly seen: number;
}
export interface HostRoom {
  readonly participants: ReadonlyMap<string, Participant>;
  /** Answers to the current question, by participant. */
  readonly answers: ReadonlyMap<string, number>;
  readonly question: RoomQuestion | null;
  /** Position of the right option. Stays with the host until the result is shown. */
  readonly correct: number | null;
}
export const EMPTY_ROOM: HostRoom = {
  participants: new Map(),
  answers: new Map(),
  question: null,
  correct: null,
};

/** What a message from a student changes. Everything else is ignored. */
export function receive(room: HostRoom, message: RoomMessage, now: number): HostRoom {
  switch (message.type) {
    case "hello": {
      const isNew = !room.participants.has(message.id);
      if (isNew && room.participants.size >= ROOM.participants) return room;
      const participants = new Map(room.participants);
      return {
        ...room,
        participants: participants.set(message.id, { name: message.name, seen: now }),
      };
    }
    case "answer": {
      const { question } = room;
      if (
        !question?.isOpen ||
        question.id !== message.question ||
        message.option >= question.options.length ||
        !room.participants.has(message.id)
      )
        return room;
      // As long as the question is open, the last answer counts.
      return { ...room, answers: new Map(room.answers).set(message.id, message.option) };
    }
    case "leave": {
      const participants = new Map(room.participants);
      participants.delete(message.id);
      return { ...room, participants };
    }
    default:
      return room;
  }
}
/** Removes students who have not been heard of. Their answers still count. */
export function dropSilent(room: HostRoom, now: number): HostRoom {
  const present = [...room.participants].filter(([, p]) => now - p.seen < 3 * ROOM.pingMs + 5000);
  return present.length === room.participants.size
    ? room
    : { ...room, participants: new Map(present) };
}
export const ask = (
  room: HostRoom,
  question: Pick<RoomQuestion, "id" | "prompt" | "options">,
  correct: number | null,
): HostRoom => ({
  ...room,
  answers: new Map(),
  correct,
  question: { ...question, isOpen: true, result: null },
});
export const countAnswers = ({ question, answers }: HostRoom): number[] =>
  (question?.options ?? []).map((_, i) => [...answers.values()].filter((a) => a === i).length);
export const closeQuestion = (room: HostRoom): HostRoom =>
  room.question ? { ...room, question: { ...room.question, isOpen: false } } : room;
export const showResult = (room: HostRoom): HostRoom =>
  room.question
    ? {
        ...room,
        question: {
          ...room.question,
          isOpen: false,
          result: { correct: room.correct, counts: countAnswers(room) },
        },
      }
    : room;
export const clearQuestion = (room: HostRoom): HostRoom => ({
  ...room,
  question: null,
  correct: null,
  answers: new Map(),
});

export type StudentRoom =
  | { readonly status: "joining" | "ended"; readonly state: RoomState | null }
  | { readonly status: "joined"; readonly state: RoomState };
/** The first host that answers is the host. Late and foreign messages change nothing. */
export function follow(room: StudentRoom, message: RoomMessage, now: number): StudentRoom {
  if (room.status === "ended") return room;
  if (message.type === "end")
    return room.state?.host === message.host ? { status: "ended", state: room.state } : room;
  if (message.type !== "state" || message.endsAt <= now) return room;
  if (room.state && (room.state.host !== message.host || message.seq <= room.state.seq))
    return room;
  return { status: "joined", state: message };
}

/** Asks for the operation after the current step, with others of this execution to choose from. */
export function nextStepQuestion(history: ExecutionHistory, index: number) {
  const next = history.summaries[index + 1]?.op;
  if (!next) return null;
  const others = [...new Set(history.summaries.map((s) => s.op))].filter((op) => op !== next);
  if (others.length === 0) return null;
  const options = shuffle(
    [next, ...shuffle(others, createRandom(index + 1)).slice(0, 3)],
    createRandom(index + 7),
  );
  return { prompt: "What does the algorithm do next?", options, correct: options.indexOf(next) };
}
