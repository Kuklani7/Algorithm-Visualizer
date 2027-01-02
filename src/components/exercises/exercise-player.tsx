"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Eye, Lightbulb, RotateCcw } from "lucide-react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { GraphFigure, InputEditor } from "@/components/inputs/input-editor";
import { AnswerForm } from "@/components/learn/answer-form";
import { FigureViews, STAGE } from "@/components/learn/figure-views";
import { Feedback } from "@/components/learn/help";
import { Button } from "@/components/ui/button";
import { prepareExercise, type Answer, type PreparedExercise } from "@/exercises/prepare";
import type { CustomExercise } from "@/exercises/schema";
import type { GraphInput } from "@/types/graph";
import type { Fields, Values } from "@/types/input";
import type { TableView } from "@/types/view";
import { cx } from "@/utils/format";

type Prepared =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly exercise: PreparedExercise }
  | { readonly status: "problem"; readonly message: string };

/** Builds the question again whenever the task changes. */
export function usePrepared(exercise: CustomExercise): Prepared {
  const key = JSON.stringify(exercise.task);
  const [prepared, setPrepared] = useState<{ key: string; result: Prepared } | null>(null);
  useEffect(() => {
    let isCurrent = true;
    const set = (result: Prepared) => isCurrent && setPrepared({ key, result });
    prepareExercise(JSON.parse(key) as CustomExercise["task"]).then(
      (ready) => set({ status: "ready", exercise: ready }),
      (error: unknown) =>
        set({
          status: "problem",
          message: error instanceof Error ? error.message : "This exercise cannot be used.",
        }),
    );
    return () => {
      isCurrent = false;
    };
  }, [key]);
  return prepared?.key === key ? prepared.result : { status: "loading" };
}

/** An exercise that someone can answer. */
export function ExercisePlayer({
  exercise,
  isPreview = false,
}: {
  exercise: CustomExercise;
  isPreview?: boolean;
}) {
  const prepared = usePrepared(exercise);
  const [attempt, setAttempt] = useState(0);
  const Heading = isPreview ? "h3" : "h1";
  return (
    <article data-exercise={prepared.status}>
      <header className="pb-5">
        <Heading
          className={cx(
            "font-semibold tracking-tight break-words",
            isPreview ? "text-xl" : "text-3xl",
          )}
        >
          {exercise.title}
        </Heading>
        {exercise.objective && <p className="mt-1.5 text-muted">{exercise.objective}</p>}
        <p className="mt-1 text-sm text-muted">{exercise.difficulty}</p>
        {exercise.description && (
          <p className="mt-3 max-w-[75ch] leading-relaxed whitespace-pre-line">
            {exercise.description}
          </p>
        )}
      </header>
      {prepared.status === "loading" && <p className="text-muted">Preparing the exercise…</p>}
      {prepared.status === "problem" && (
        <p
          role="alert"
          className="rounded-lg border border-(--bad-stroke) bg-(--bad-fill) px-4 py-3 text-sm text-(--bad-text)"
        >
          This exercise cannot be used yet. {prepared.message}
        </p>
      )}
      {prepared.status === "ready" && (
        <Round
          key={`${attempt}-${JSON.stringify(exercise.task)}`}
          exercise={exercise}
          prepared={prepared.exercise}
          onRestart={() => setAttempt(attempt + 1)}
        />
      )}
    </article>
  );
}

function Round({
  exercise,
  prepared,
  onRestart,
}: {
  exercise: CustomExercise;
  prepared: PreparedExercise;
  onRestart: () => void;
}) {
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState<readonly string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"open" | "solved" | "shown">("open");
  const { input, figure } = prepared;
  const shown = Math.min(hints, exercise.hints.length);
  const answer = (given: Answer) => {
    const result = prepared.check(given);
    setMessage(result.message);
    setTries([...tries, typeof given === "string" ? given : JSON.stringify(given)]);
    if (result.isCorrect) setOutcome("solved");
  };
  return (
    <div className={cx("grid gap-4", figure && "xl:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)]")}>
      {figure && (
        <section
          aria-label="Data"
          className={cx(STAGE, "self-start overflow-hidden rounded-xl border")}
        >
          <FigureViews figure={figure} />
        </section>
      )}
      <section
        aria-label="Task"
        className="min-w-0 space-y-4 self-start rounded-xl border bg-surface p-4"
      >
        <h2 className="text-lg leading-snug font-semibold">{prepared.question}</h2>
        {prepared.points && (
          <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
            {prepared.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {prepared.code && (
          <pre className="relative overflow-x-auto rounded-lg bg-raised p-3 font-mono text-sm leading-relaxed">
            {prepared.code}
          </pre>
        )}
        {outcome === "open" ? (
          <>
            {input.kind === "text" && <AnswerForm format={input.format} onAnswer={answer} />}
            {input.kind === "options" && (
              <AnswerForm options={input.options} rejected={tries} onAnswer={answer} />
            )}
            {input.kind === "cells" && (
              <TableForm view={input.view} cells={input.cells} onAnswer={answer} />
            )}
            {input.kind === "input" && (
              <InputForm fields={input.fields} initial={input.initial} onAnswer={answer} />
            )}
            {message && (
              <Feedback key={tries.length} isCorrect={false}>
                {message}
              </Feedback>
            )}
            {shown > 0 && (
              <ol
                aria-label="Hints"
                className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed"
              >
                {exercise.hints.slice(0, shown).map((hint, i) => (
                  <li key={i}>{hint}</li>
                ))}
              </ol>
            )}
            <div className="flex flex-wrap gap-2">
              {shown < exercise.hints.length && (
                <Button icon={Lightbulb} onClick={() => setHints(hints + 1)}>
                  {shown === 0 ? "Hint" : "Next hint"} ({shown + 1} of {exercise.hints.length})
                </Button>
              )}
              {exercise.allowSolution && (
                <Button icon={Eye} onClick={() => setOutcome("shown")}>
                  Show the solution
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            {outcome === "solved" ? (
              <>
                <Feedback isCorrect>{message ?? ""}</Feedback>
                <p className="text-sm text-muted">
                  {tries.length === 1 ? "Solved at the first attempt" : `${tries.length} attempts`},{" "}
                  {shown === 1 ? "1 hint" : `${shown} hints`}.
                </p>
              </>
            ) : (
              <p role="status" data-solution className="leading-relaxed break-words">
                <span className="font-semibold">A solution: </span>
                {prepared.solution}
              </p>
            )}
            {exercise.explanation && (
              <p className="leading-relaxed whitespace-pre-line text-muted">
                {exercise.explanation}
              </p>
            )}
            <Button icon={RotateCcw} onClick={onRestart}>
              Try it again
            </Button>
          </>
        )}
      </section>
    </div>
  );
}

function TableForm({
  view,
  cells,
  onAnswer,
}: {
  view: TableView;
  cells: readonly string[];
  onAnswer: (answer: Answer) => void;
}) {
  const [given, setGiven] = useState<Readonly<Record<string, string>>>({});
  const isOpen = useMemo(() => new Set(cells), [cells]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAnswer(given);
      }}
      className="space-y-3"
    >
      <div className="relative overflow-x-auto pb-1">
        <table className="text-center text-sm">
          <caption className="pb-2 text-left font-medium">{view.title}</caption>
          <thead>
            <tr>
              <td />
              {view.columns.map((c, i) => (
                <th key={i} scope="col" className="px-1 py-1 font-mono font-medium text-muted">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row, r) => (
              <tr key={r}>
                <th scope="row" className="pr-2 text-right font-mono font-medium text-muted">
                  {row.label}
                </th>
                {row.cells.map((cell, c) => {
                  const key = `${r}:${c}`;
                  return (
                    <td key={c} className="p-0.5">
                      {isOpen.has(key) ? (
                        <input
                          aria-label={`Row ${row.label}, column ${view.columns[c] ?? c}`}
                          value={given[key] ?? ""}
                          maxLength={12}
                          autoComplete="off"
                          onChange={(e) => setGiven({ ...given, [key]: e.target.value })}
                          className={cx(INPUT_CLASS, "w-12 px-1 text-center")}
                        />
                      ) : (
                        <span className="grid h-8 min-w-10 place-items-center rounded-md bg-raised px-1 font-mono">
                          {cell.value ?? ""}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Write ∞ or inf for infinity.</p>
      <Button type="submit" variant="primary" className="min-h-9 px-4">
        Check table
      </Button>
    </form>
  );
}

function InputForm({
  fields,
  initial,
  onAnswer,
}: {
  fields: Fields;
  initial: Values;
  onAnswer: (answer: Answer) => void;
}) {
  const [values, setValues] = useState(initial);
  const id = useId();
  const graph = Object.entries(fields).find(([, f]) => f.type === "graph");
  const field = graph?.[1].type === "graph" ? graph[1] : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAnswer(values);
      }}
      className="space-y-3"
      aria-labelledby={id}
    >
      <p id={id} className="text-sm font-medium">
        Your input
      </p>
      {graph && field && (
        <GraphFigure
          input={values[graph[0]] as GraphInput}
          field={field}
          className="max-h-72 min-h-40 rounded-lg border bg-bg"
        />
      )}
      <InputEditor
        fields={fields}
        values={values}
        onChange={(patch) => setValues({ ...values, ...patch })}
      />
      <Button type="submit" variant="primary" className="min-h-9 px-4">
        Check answer
      </Button>
    </form>
  );
}
