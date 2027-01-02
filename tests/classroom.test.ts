import { afterEach, describe, expect, it } from "vitest";
import { insertionSort } from "@/algorithms/sorting";
import {
  createCode,
  messageSchema,
  readCode,
  ROOM,
  type RoomMessage,
  type RoomState,
} from "@/classroom/protocol";
import {
  ask,
  clearQuestion,
  closeQuestion,
  countAnswers,
  dropSilent,
  EMPTY_ROOM,
  follow,
  nextStepQuestion,
  receive,
  showResult,
  type StudentRoom,
} from "@/classroom/room";
import { openLocal, type Transport } from "@/classroom/transport";
import { defaultValues, execute } from "@/engine/execute";

const A = "student-a",
  B = "student-b",
  Q = "question-1";
const hello = (id: string): RoomMessage => ({ type: "hello", id, name: id });
const answer = (id: string, option: number, question = Q): RoomMessage => ({
  type: "answer",
  id,
  question,
  option,
});
const state = (seq: number, host = "host-0001"): RoomState => ({
  type: "state",
  host,
  seq,
  endsAt: 1000,
  isPlaying: false,
  session: null,
  question: null,
});

describe("room codes", () => {
  it("are unambiguous and forgiving to type", () => {
    const code = createCode((n) => crypto.getRandomValues(new Uint8Array(n)));
    expect(code).toHaveLength(ROOM.codeLength);
    expect(code).not.toMatch(/[01OIL]/);
    expect(readCode(` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} `)).toBe(code);
    expect(readCode("ABC")).toBeNull();
    expect(readCode("ABC<1>")).toBeNull();
  });
});

describe("leading a room", () => {
  const open = () =>
    ask(
      [hello(A), hello(B)].reduce((r, m) => receive(r, m, 0), EMPTY_ROOM),
      { id: Q, prompt: "?", options: ["x", "y"] },
      1,
    );
  it("counts one answer per person, and the last one", () => {
    const room = [answer(A, 0), answer(A, 1), answer(B, 1)].reduce(
      (r, m) => receive(r, m, 0),
      open(),
    );
    expect(countAnswers(room)).toEqual([0, 2]);
  });
  it("ignores strangers, other questions, impossible options and late answers", () => {
    const room = open();
    for (const m of [answer("stranger-1", 0), answer(A, 0, "question-0"), answer(A, 5)])
      expect(receive(room, m, 0)).toBe(room);
    const closed = closeQuestion(room);
    expect(receive(closed, answer(A, 0), 0)).toBe(closed);
  });
  it("keeps the right answer to itself until the result is shown", () => {
    const room = receive(open(), answer(A, 1), 0);
    expect(JSON.stringify(room.question)).not.toContain("correct");
    expect(showResult(room).question?.result).toEqual({ correct: 1, counts: [0, 1] });
    expect(clearQuestion(room).question).toBeNull();
  });
  it("forgets people who are silent, and limits the room", () => {
    expect(dropSilent(open(), 10 * ROOM.pingMs).participants.size).toBe(0);
    let room = EMPTY_ROOM;
    for (let i = 0; i < ROOM.participants + 5; i++) room = receive(room, hello(`student-${i}`), 0);
    expect(room.participants.size).toBe(ROOM.participants);
  });
  it("asks about the real next operation", () => {
    const { history } = execute(insertionSort, defaultValues(insertionSort));
    const q = nextStepQuestion(history, 3);
    expect(q?.options[q.correct]).toBe(history.summaries[4]?.op);
    expect(nextStepQuestion(history, history.length - 1)).toBeNull();
  });
});

describe("following a room", () => {
  const start: StudentRoom = { status: "joining", state: null };
  it("ignores messages that are late or from someone else", () => {
    const room = follow(start, state(5), 0);
    expect(follow(room, state(4), 0)).toBe(room);
    expect(follow(room, state(9, "host-0002"), 0)).toBe(room);
    expect(follow(room, { type: "end", host: "host-0002" }, 0)).toBe(room);
    expect(follow(room, state(6), 0).state?.seq).toBe(6);
    expect(follow(room, { type: "end", host: "host-0001" }, 0).status).toBe("ended");
  });
  it("does not enter a room whose time is over", () => {
    expect(follow(start, state(1), 2000).status).toBe("joining");
  });
});

describe("local transport", () => {
  const opened: Transport[] = [];
  afterEach(() => opened.splice(0).forEach((t) => t.close()));
  it("delivers valid messages between tabs and drops others", async () => {
    const got: RoomMessage[] = [];
    opened.push(
      openLocal(
        "AAAAAA",
        (m) => got.push(m),
        () => undefined,
      ),
    );
    const other = openLocal(
      "AAAAAA",
      () => undefined,
      () => undefined,
    );
    opened.push(other);
    other.send({ type: "nonsense" } as unknown as RoomMessage);
    other.send(hello(A));
    await new Promise((r) => setTimeout(r, 50));
    expect(got).toEqual([hello(A)]);
  });
  it("refuses damaged messages", () => {
    expect(messageSchema.safeParse({ type: "hello", id: A, name: "" }).success).toBe(false);
    expect(messageSchema.safeParse({ ...state(1), session: { v: 1 } }).success).toBe(false);
  });
});
