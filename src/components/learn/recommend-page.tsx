"use client";

import Link from "next/link";
import { useState } from "react";
import { getEntry, type AlgorithmId } from "@/algorithms/catalog";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  answerQuestion,
  GUIDES,
  openQuestions,
  recommend,
  type Answers,
  type Guide,
} from "@/learning/recommend";

export function RecommendPage() {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const questions = guide ? openQuestions(guide, answers) : [];
  const firstOpen = questions.findIndex((q) => answers[q.id] === undefined);
  const visible = firstOpen === -1 ? questions : questions.slice(0, firstOpen + 1);
  const result = guide && recommend(guide, answers);

  return (
    <>
      <PageHeader title="Which algorithm should I use?">
        <p>
          Answer a few questions about your problem. Fixed rules lead to the recommendation, and you
          can see what it assumes and what else would work.
        </p>
      </PageHeader>
      <div className="grid gap-8 pb-14 lg:grid-cols-2">
        <div className="space-y-6">
          <Choices
            legend="What kind of problem is it?"
            value={guide?.id}
            options={GUIDES.map((g) => [g.id, g.title])}
            onChange={(id) => {
              setGuide(GUIDES.find((g) => g.id === id) ?? null);
              setAnswers({});
            }}
          />
          {guide &&
            visible.map((q) => (
              <Choices
                key={`${guide.id}-${q.id}`}
                legend={q.text}
                value={answers[q.id]}
                options={q.options}
                onChange={(value) => setAnswers(answerQuestion(guide, answers, q.id, value))}
              />
            ))}
          {guide && (
            <Button
              onClick={() => {
                setGuide(null);
                setAnswers({});
              }}
            >
              Start over
            </Button>
          )}
        </div>
        <div aria-live="polite">
          {result ? (
            <section
              aria-label="Recommendation"
              className="rounded-xl border border-primary/60 bg-surface p-5 lg:sticky lg:top-20"
            >
              <p className="text-sm text-muted">Recommendation</p>
              <h2 className="text-2xl font-semibold tracking-tight">
                {getEntry(result.algorithm).name}
              </h2>
              <p className="mt-3 leading-relaxed">{result.reason}</p>
              <p className="mt-3 flex flex-wrap gap-x-6 text-sm text-muted">
                <span>
                  Time <span className="font-mono text-fg">{result.time}</span>
                </span>
                <span>
                  Space <span className="font-mono text-fg">{result.space}</span>
                </span>
              </p>
              <h3 className="mt-5 text-sm font-semibold">This assumes</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {result.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              <Others title="Alternatives" list={result.alternatives} />
              <Others title="Less suitable here" list={result.unsuitable} />
              <Link
                href={getEntry(result.algorithm).href}
                className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary/85"
              >
                Open {getEntry(result.algorithm).name}
              </Link>
            </section>
          ) : (
            <p className="rounded-xl border border-dashed p-6 leading-relaxed text-muted">
              {guide
                ? "The recommendation appears here when all questions are answered."
                : "Choose the kind of problem to begin."}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function Others({
  title,
  list,
}: {
  title: string;
  list: readonly (readonly [AlgorithmId, string])[];
}) {
  return (
    <>
      <h3 className="mt-5 text-sm font-semibold">{title}</h3>
      <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed">
        {list.map(([id, why]) => (
          <li key={id}>
            <Link href={getEntry(id).href} className="font-medium text-secondary hover:underline">
              {getEntry(id).name}
            </Link>
            . <span className="text-muted">{why}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Choices({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: string | undefined;
  options: readonly (readonly [value: string, label: string])[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 grid gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className="flex items-start gap-2.5 rounded-lg border bg-surface px-3 py-2 text-sm leading-relaxed transition-colors hover:bg-raised has-checked:border-primary has-checked:bg-primary/10"
          >
            <input
              type="radio"
              name={legend}
              checked={value === v}
              onChange={() => onChange(v)}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
