"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { ROOM, type RoomMessage } from "@/classroom/protocol";
import { follow, type StudentRoom } from "@/classroom/room";
import type { OpenTransport, Transport } from "@/classroom/transport";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Stage } from "@/components/workspace/stage";
import { StepExplanation } from "@/components/workspace/step-explanation";
import { getEntry } from "@/algorithms/catalog";
import { openSession } from "@/store/playground-session";
import { useWorkspaceStore } from "@/store/workspace-store";
import { AnswerBars } from "./answer-bars";

const PATIENCE = 6000;

export function Student({
  code,
  name,
  open,
  onLeave,
}: {
  code: string;
  name: string;
  open: OpenTransport;
  onLeave: () => void;
}) {
  const [room, setRoom] = useState<StudentRoom>({ status: "joining", state: null });
  const [isSilent, setSilent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [given, setGiven] = useState<{ question: string; option: number } | null>(null);
  const [id] = useState(() => crypto.randomUUID());
  const transport = useRef<Transport | null>(null);
  const shownInput = useRef("");

  useEffect(() => {
    const onMessage = (message: RoomMessage) => setRoom((r) => follow(r, message, Date.now()));
    const opened = open(code, onMessage, setProblem);
    transport.current = opened;
    const hello = () => opened.send({ type: "hello", id, name });
    hello();
    const ping = setInterval(hello, ROOM.pingMs);
    const patience = setTimeout(() => setSilent(true), PATIENCE);
    const leave = () => opened.send({ type: "leave", id });
    window.addEventListener("pagehide", leave);
    return () => {
      leave();
      clearInterval(ping);
      clearTimeout(patience);
      window.removeEventListener("pagehide", leave);
      opened.close();
    };
  }, [code, id, name, open]);

  const session = room.state?.session?.kind === "playground" ? room.state.session : null;
  useEffect(() => {
    if (!session) return;
    const input = JSON.stringify([session.algorithm, session.values]);
    // Only a new input runs the algorithm again. Otherwise it is enough to change the step.
    if (input === shownInput.current) {
      useWorkspaceStore.getState().seek(session.step);
      return;
    }
    shownInput.current = input;
    openSession(session).catch((error: unknown) =>
      setProblem(error instanceof Error ? error.message : "The input could not be opened."),
    );
  }, [session]);

  if (room.status !== "joined")
    return (
      <div className="py-20">
        <h1 className="text-2xl font-semibold">
          {room.status === "ended"
            ? "The room has ended"
            : isSilent
              ? `Nobody answers in room ${code}`
              : `Joining room ${code}`}
        </h1>
        <p role="status" className="mt-2 mb-6 text-muted">
          {room.status === "ended"
            ? "Thank you for taking part."
            : isSilent
              ? "Check the code. You are let in as soon as the room opens."
              : "Waiting for the person who leads."}
        </p>
        {problem && <p role="alert">{problem}</p>}
        <Button onClick={onLeave}>Back</Button>
      </div>
    );

  const { question } = room.state;
  const mine = given && given.question === question?.id ? given.option : null;
  return (
    <div className="pt-6 pb-16">
      <header className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <h1 className="text-xl font-semibold">
          {session ? getEntry(session.algorithm).name : "Waiting for an algorithm"}
        </h1>
        <p className="text-muted">
          Room {code}, as {name}
        </p>
        <Button icon={LogOut} className="ml-auto" onClick={onLeave}>
          Leave
        </Button>
      </header>
      {problem && (
        <p role="alert" className="mb-4 rounded-lg border bg-raised px-4 py-2 text-sm">
          {problem}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Execution" className="overflow-hidden rounded-xl border bg-surface">
          {/* The leader decides what is shown, so the drawing does not react here. */}
          <div inert data-readonly className="h-[55vh] min-h-80">
            <Stage />
          </div>
          {!question?.isOpen && (
            <div className="border-t px-4 py-2">
              <StepExplanation />
            </div>
          )}
        </section>
        <Panel title="Question">
          {!question ? (
            <p className="text-sm text-muted">There is no question right now.</p>
          ) : question.result ? (
            <div className="space-y-4">
              <p className="font-medium">{question.prompt}</p>
              <AnswerBars
                options={question.options}
                counts={question.result.counts}
                correct={question.result.correct}
              />
              {mine !== null && (
                <p role="status" className="text-sm">
                  Your answer: {question.options[mine]}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="font-medium">{question.prompt}</p>
              <div role="group" aria-label="Answers" className="grid gap-2">
                {question.options.map((option, i) => (
                  <Button
                    key={i}
                    disabled={!question.isOpen}
                    aria-pressed={mine === i}
                    className={mine === i ? "min-h-10 border-primary bg-primary/10" : "min-h-10"}
                    onClick={() => {
                      setGiven({ question: question.id, option: i });
                      transport.current?.send({
                        type: "answer",
                        id,
                        question: question.id,
                        option: i,
                      });
                    }}
                  >
                    {option}
                  </Button>
                ))}
              </div>
              <p role="status" className="text-sm text-muted">
                {!question.isOpen
                  ? "No more answers are taken."
                  : mine !== null
                    ? "Your answer has been sent. You can still change it."
                    : ""}
              </p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
