"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { Button } from "@/components/ui/button";
import { Legend } from "@/components/visualization/legend";
import { StepViews } from "@/components/visualization/step-views";
import { logActivity } from "@/learning/activity";
import { areaOf } from "@/learning/areas";
import {
  createPredictions,
  isCorrect,
  showAnswer,
  type PredictableId,
} from "@/learning/predictions";
import type { AlgorithmModule } from "@/types/algorithm";
import { AnswerForm } from "./answer-form";
import { STAGE } from "./figure-views";
import { Feedback, HelpBar } from "./help";

interface SessionProps {
  id: PredictableId;
  algorithm: AlgorithmModule;
  seed: number;
  onNewInput: () => void;
}

/** A few questions about one execution. Give it a new `key` for another input. */
export function PredictionSession({ id, algorithm, seed, onNewInput }: SessionProps) {
  const { runs, questions } = useMemo(
    () => createPredictions(id, algorithm, seed),
    [id, algorithm, seed],
  );
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<readonly string[]>([]);
  const [hints, setHints] = useState(0);
  const [outcome, setOutcome] = useState<"open" | "solved" | "shown">("open");
  const [results, setResults] = useState<readonly boolean[]>([]);

  const question = questions[at];
  const run = question && runs[question.run];
  if (!question || !run) {
    const right = results.filter(Boolean).length;
    return (
      <div data-session="done" className="space-y-4 rounded-xl border bg-surface p-6">
        <h2 className="text-lg font-semibold">
          {right} of {results.length} correct at the first attempt
        </h2>
        <p className="max-w-[65ch] text-sm leading-relaxed text-muted">
          {right === results.length
            ? "You followed every decision. Another input will show whether it was luck."
            : "Watch the whole execution in the workspace, or try another input."}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" icon={RotateCcw} onClick={onNewInput}>
            Practice with another input
          </Button>
          <Link
            href={getEntry(id).href}
            className="text-sm font-medium text-secondary hover:underline"
          >
            Open {getEntry(id).name}
          </Link>
        </div>
      </div>
    );
  }

  const isOpen = outcome === "open";
  // The next step stays hidden until the question has been answered.
  const step = run.history.at(question.step + (isOpen ? 0 : 1));
  const record = (isRight: boolean) => {
    // Only the first attempt counts. Later ones are for learning.
    if (wrong.length > 0) return;
    setResults((r) => [...r, isRight]);
    logActivity({
      kind: "prediction",
      subject: id,
      category: areaOf(id),
      isCorrect: isRight,
      hints,
    });
  };
  const answer = (given: string) => {
    if (!isOpen) return;
    const isRight = isCorrect(question, given);
    record(isRight);
    if (isRight) setOutcome("solved");
    else setWrong((w) => [...w, given]);
  };
  const proceed = () => {
    setAt(at + 1);
    setWrong([]);
    setHints(0);
    setOutcome("open");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section
        aria-label="Visualization"
        className="min-w-0 overflow-hidden rounded-xl border bg-surface"
      >
        {step && (
          <>
            <div className={STAGE}>
              <StepViews module={algorithm} values={run.values} step={step} slot="stage" />
            </div>
            <div className="border-t px-4 py-1.5">
              <Legend entries={algorithm.legend} />
            </div>
            <p className="border-t px-4 py-2.5 text-sm leading-relaxed">
              <span className="font-semibold text-highlight">{step.op}. </span>
              {step.text}
            </p>
            {step.views.some((v) => v.slot !== "stage") && (
              <div className="flex flex-wrap items-start gap-x-8 gap-y-3 border-t px-4 py-3">
                <StepViews module={algorithm} values={run.values} step={step} slot="panel" />
              </div>
            )}
          </>
        )}
      </section>

      <section
        aria-label="Question"
        className="space-y-4 self-start rounded-xl border bg-surface p-4"
      >
        <p className="text-sm text-muted tabular-nums">
          Question {at + 1} of {questions.length}, after step {question.step + 1} of{" "}
          {run.history.length}
        </p>
        <h2 className="text-lg leading-snug font-semibold">{question.prompt}</h2>
        {isOpen ? (
          <>
            <AnswerForm
              key={at}
              options={question.options ?? null}
              isNumber
              rejected={wrong}
              onAnswer={answer}
            />
            {wrong.length > 0 && (
              <Feedback key={wrong.length} isCorrect={false}>
                Try again, or use a hint. The score counts first attempts only.
              </Feedback>
            )}
            <HelpBar
              hints={question.hints}
              shown={hints}
              onHint={() => setHints(hints + 1)}
              revealLabel="Show the answer"
              onReveal={() => {
                record(false);
                setOutcome("shown");
              }}
            />
          </>
        ) : (
          <>
            {outcome === "solved" ? (
              <Feedback isCorrect>{question.explanation}</Feedback>
            ) : (
              <p role="status" className="text-sm leading-relaxed">
                <span className="font-semibold">The answer is {showAnswer(question)}. </span>
                {question.explanation}
              </p>
            )}
            <Button variant="primary" icon={ArrowRight} onClick={proceed}>
              {at + 1 < questions.length ? "Next question" : "See the result"}
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
