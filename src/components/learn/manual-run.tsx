"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ListChecks, RotateCcw, Undo2 } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { Button } from "@/components/ui/button";
import { logActivity } from "@/learning/activity";
import { areaOf } from "@/learning/areas";
import * as manual from "@/learning/manual";
import { AnswerForm } from "./answer-form";
import { FigureViews, STAGE } from "./figure-views";
import { Feedback, HelpBar } from "./help";

/** The user plays the algorithm. Give it a new `key` for another input. */
export function ManualRun({
  exercise,
  seed,
  onNewInput,
}: {
  exercise: manual.Exercise;
  seed: number;
  onNewInput: () => void;
}) {
  const [state, setState] = useState(() => manual.begin(exercise.start(seed)));
  const [shownHints, setShownHints] = useState(0);
  const [isLogged, setIsLogged] = useState(false);
  const position = manual.currentPosition(state);
  const isDone = manual.isFinished(state);
  const { right, total } = manual.score(state);

  const update = (next: manual.ManualState) => {
    if (next.log.length !== state.log.length) setShownHints(0);
    setState(next);
    if (!manual.isFinished(next) || isLogged) return;
    setIsLogged(true);
    logActivity({
      kind: "manual",
      subject: exercise.id,
      category: areaOf(exercise.id),
      mistakes: next.mistakes,
      hints: next.hints,
      wasRevealed: next.wasRevealed,
    });
  };
  const answer = (given: string) => update(manual.answer(state, given));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section
        aria-label="Visualization"
        className="min-w-0 self-start overflow-hidden rounded-xl border bg-surface"
      >
        <div className={STAGE}>
          <FigureViews
            figure={position}
            onVertex={(id) => {
              if (position.options?.some((o) => o.value === id)) answer(id);
            }}
          />
        </div>
        <div className="flex items-center gap-3 border-t px-4 py-2.5 text-sm">
          <span className="text-muted">Progress</span>
          <progress
            value={position.progress}
            max={1}
            aria-label="Progress of the exercise"
            className="h-1.5 flex-1 accent-primary"
          />
          <span className="tabular-nums">{Math.round(position.progress * 100)}%</span>
        </div>
      </section>

      <div className="min-w-0 space-y-4">
        <section aria-label="Decision" className="space-y-4 rounded-xl border bg-surface p-4">
          <p className="text-sm leading-relaxed text-muted">{exercise.task}</p>
          {isDone ? (
            <div data-session="done" className="space-y-3">
              <h2 className="text-lg font-semibold">{position.result}</h2>
              <p className="text-sm leading-relaxed">
                {right} of {total} decisions were right at the first attempt, without the solution.{" "}
                {state.mistakes} {state.mistakes === 1 ? "mistake" : "mistakes"}, {state.hints}{" "}
                {state.hints === 1 ? "hint" : "hints"}.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" icon={ArrowRight} onClick={onNewInput}>
                  Another input
                </Button>
                <Link
                  href={getEntry(exercise.id).href}
                  className="text-sm font-medium text-secondary hover:underline"
                >
                  Open {getEntry(exercise.id).name}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-lg leading-snug font-semibold">{position.prompt}</h2>
              <AnswerForm
                key={state.log.length}
                options={position.options}
                isNumber
                onAnswer={answer}
              />
              {state.feedback && (
                <Feedback isCorrect={state.feedback.isCorrect}>{state.feedback.text}</Feedback>
              )}
              <HelpBar
                hints={position.hints}
                shown={shownHints}
                onHint={() => {
                  setShownHints(shownHints + 1);
                  setState(manual.takeHint(state));
                }}
                revealLabel="Show next action"
                onReveal={() => update(manual.showNext(state))}
              />
            </>
          )}
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Button
              icon={Undo2}
              disabled={state.log.length === 0}
              onClick={() => update(manual.undo(state))}
            >
              Undo
            </Button>
            <Button
              icon={RotateCcw}
              onClick={() => {
                setState(manual.begin(exercise.start(seed)));
                setShownHints(0);
                setIsLogged(false);
              }}
            >
              Start over
            </Button>
            {!isDone && (
              <Button icon={ListChecks} onClick={() => update(manual.solve(state))}>
                Complete solution
              </Button>
            )}
          </div>
        </section>
        {state.log.length > 0 && (
          <section aria-label="Your decisions" className="rounded-xl border bg-surface p-4">
            <h3 className="text-sm font-semibold">Decisions so far</h3>
            <ol className="mt-2 max-h-72 list-decimal space-y-1.5 overflow-y-auto pl-6 text-sm leading-relaxed">
              {state.log.map((entry, i) => (
                <li key={i}>
                  <span className="font-medium">{entry.answer}</span>
                  {entry.by === "help" && <span className="text-muted"> (shown)</span>}
                  <span className="text-muted">. {entry.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
