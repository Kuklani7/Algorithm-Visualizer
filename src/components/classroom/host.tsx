"use client";

import { useEffect, useRef, useState } from "react";
import { CircleHelp, DoorClosed, Eye, Lock, X } from "lucide-react";
import { ALL_ENTRIES, isAlgorithmId } from "@/algorithms/catalog";
import { ROOM, type RoomMessage } from "@/classroom/protocol";
import {
  ask,
  clearQuestion,
  closeQuestion,
  countAnswers,
  dropSilent,
  EMPTY_ROOM,
  nextStepQuestion,
  receive,
  showResult,
  type HostRoom,
} from "@/classroom/room";
import type { OpenTransport, Transport } from "@/classroom/transport";
import { PlaybackBar } from "@/components/controls/playback-bar";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Panel } from "@/components/ui/panel";
import { Stage } from "@/components/workspace/stage";
import { StepExplanation } from "@/components/workspace/step-explanation";
import { usePlaybackTimer } from "@/hooks/use-playback-timer";
import { currentSession } from "@/store/playground-session";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";
import { cx } from "@/utils/format";
import { AnswerBars } from "./answer-bars";

export function Host({
  code,
  open,
  onLeave,
}: {
  code: string;
  open: OpenTransport;
  onLeave: () => void;
}) {
  const [room, setRoom] = useState<HostRoom>(EMPTY_ROOM);
  const [problem, setProblem] = useState<string | null>(null);
  const [host] = useState(() => crypto.randomUUID());
  const [endsAt] = useState(() => Date.now() + ROOM.lifetimeMs);
  const transport = useRef<Transport | null>(null);
  const seq = useRef(0);
  const question = useRef(room.question);
  const algorithmId = useWorkspaceStore((s) => s.algorithmId);
  const index = useWorkspaceStore((s) => s.playback.index);
  const isPlaying = useWorkspaceStore((s) => s.playback.isPlaying);
  const values = useWorkspaceStore((s) => s.values);
  const history = useWorkspaceStore((s) => s.history);
  usePlaybackTimer();

  useEffect(() => {
    const { algorithmId: current, open: start } = useWorkspaceStore.getState();
    void start(current ?? "bfs");
  }, []);

  const publish = useRef(() => undefined as void);
  useEffect(() => {
    publish.current = () =>
      transport.current?.send({
        type: "state",
        host,
        seq: seq.current++,
        endsAt,
        isPlaying: useWorkspaceStore.getState().playback.isPlaying,
        session: currentSession(),
        question: question.current,
      });
  }, [host, endsAt]);

  useEffect(() => {
    const onMessage = (message: RoomMessage) => {
      setRoom((r) => receive(r, message, Date.now()));
      // Someone who has just come in needs to see where everyone is.
      if (message.type === "hello") publish.current();
    };
    const opened = open(code, onMessage, setProblem);
    transport.current = opened;
    publish.current();
    const timer = setInterval(() => setRoom((r) => dropSilent(r, Date.now())), 5000);
    const end = () => opened.send({ type: "end", host });
    window.addEventListener("pagehide", end);
    return () => {
      end();
      clearInterval(timer);
      window.removeEventListener("pagehide", end);
      opened.close();
      transport.current = null;
    };
  }, [code, host, open]);
  useEffect(() => {
    const timer = setTimeout(onLeave, Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(timer);
  }, [endsAt, onLeave]);

  useEffect(() => {
    question.current = room.question;
    publish.current();
  }, [room.question, index, isPlaying, values, algorithmId]);

  const next = nextStepQuestion(history, index);
  const counts = countAnswers(room);
  const names = [...room.participants.values()].map((p) => p.name).sort();
  return (
    <div className="pt-6 pb-16">
      <header className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <h1 className="text-xl font-semibold">
          Room <span className="font-mono text-3xl tracking-[0.15em]">{code}</span>
        </h1>
        <p role="status" className="text-muted">
          {names.length === 1 ? "1 person is here" : `${names.length} people are here`}
        </p>
        <label className="ml-auto flex items-center gap-2 text-sm font-medium">
          Algorithm
          <select
            value={algorithmId ?? "bfs"}
            onChange={(e) => {
              if (isAlgorithmId(e.target.value))
                void useWorkspaceStore.getState().open(e.target.value as AlgorithmId);
            }}
            className={cx(INPUT_CLASS, "h-9 w-56 font-sans")}
          >
            {ALL_ENTRIES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <ConfirmButton
          icon={DoorClosed}
          label="End the room"
          question="Everyone is disconnected, and the answers are gone."
          confirmLabel="End the room"
          onConfirm={onLeave}
        />
      </header>
      {problem && (
        <p role="alert" className="mb-4 rounded-lg border bg-raised px-4 py-2 text-sm">
          {problem}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Execution" className="overflow-hidden rounded-xl border bg-surface">
          <div className="h-[55vh] min-h-80">
            <Stage />
          </div>
          <div className="border-t">
            <PlaybackBar />
          </div>
          <div className="border-t px-4 py-2">
            <StepExplanation />
          </div>
        </section>
        <div className="space-y-4">
          <Panel title="Question">
            {room.question ? (
              <div className="space-y-4">
                <p className="font-medium">{room.question.prompt}</p>
                <AnswerBars
                  options={room.question.options}
                  counts={counts}
                  correct={room.question.result ? room.correct : null}
                />
                <p role="status" className="text-sm text-muted">
                  {room.answers.size} of {Math.max(names.length, room.answers.size)} answered
                </p>
                <div className="flex flex-wrap gap-2">
                  {room.question.isOpen && (
                    <Button icon={Lock} onClick={() => setRoom(closeQuestion)}>
                      Stop answers
                    </Button>
                  )}
                  {!room.question.result && (
                    <Button icon={Eye} variant="primary" onClick={() => setRoom(showResult)}>
                      Show the result
                    </Button>
                  )}
                  <Button icon={X} onClick={() => setRoom(clearQuestion)}>
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <Button
                  icon={CircleHelp}
                  variant="primary"
                  disabled={!next}
                  onClick={() => {
                    if (!next) return;
                    useWorkspaceStore.getState().pause();
                    setRoom((r) => ask(r, { id: crypto.randomUUID(), ...next }, next.correct));
                  }}
                >
                  Ask what happens next
                </Button>
                <OwnQuestion
                  onAsk={(prompt, options, correct) =>
                    setRoom((r) => ask(r, { id: crypto.randomUUID(), prompt, options }, correct))
                  }
                />
              </div>
            )}
          </Panel>
          <Panel title="Participants">
            {names.length === 0 ? (
              <p className="text-sm text-muted">Nobody has joined yet.</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5 text-sm">
                {names.map((name, i) => (
                  <li key={i} className="rounded bg-raised px-2 py-0.5">
                    {name}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function OwnQuestion({
  onAsk,
}: {
  onAsk: (prompt: string, options: string[], correct: number | null) => void;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium">Ask your own question</summary>
      <form
        className="mt-3 space-y-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const prompt = String(form.get("prompt") ?? "").trim();
          const lines = String(form.get("options") ?? "")
            .split("\n")
            .map((l) => l.trim().slice(0, 160))
            .filter(Boolean);
          const marked = lines.findIndex((l) => l.startsWith("*"));
          const options = lines.map((l) => l.replace(/^\*\s*/, "")).filter(Boolean);
          if (!prompt) setProblem("Enter a question.");
          else if (options.length < 2 || options.length > ROOM.options)
            setProblem(`Enter 2 to ${ROOM.options} answers.`);
          else onAsk(prompt, options, marked === -1 ? null : marked);
        }}
      >
        <label className="block space-y-1 font-medium">
          <span>Question</span>
          <input
            name="prompt"
            maxLength={300}
            className={cx(INPUT_CLASS, "h-9 w-full font-sans font-normal")}
          />
        </label>
        <label className="block space-y-1 font-medium">
          <span>Answers, one per line. Put * before the right one.</span>
          <textarea
            name="options"
            rows={4}
            className={cx(INPUT_CLASS, "h-auto w-full py-1.5 font-sans font-normal")}
          />
        </label>
        {problem && (
          <p role="alert" className="font-medium text-(--bad-stroke)">
            {problem}
          </p>
        )}
        <Button type="submit">Ask</Button>
      </form>
    </details>
  );
}
