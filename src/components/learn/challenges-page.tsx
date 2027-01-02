"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, CircleCheck, Circle, CircleDashed, Dices } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useProgress } from "@/hooks/use-progress";
import { logActivity } from "@/learning/activity";
import { AREAS } from "@/learning/areas";
import { CHALLENGES, getChallenge, type Challenge } from "@/learning/challenges";
import { summarizeProgress } from "@/learning/progress";
import { cx } from "@/utils/format";
import { AnswerForm } from "./answer-form";
import { FigureViews, STAGE } from "./figure-views";
import { Feedback, HelpBar } from "./help";

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
const STATES = {
  solved: { label: "Solved", icon: CircleCheck },
  tried: { label: "Not solved yet", icon: CircleDashed },
  new: { label: "Not tried yet", icon: Circle },
} as const;
type ChallengeState = keyof typeof STATES;

export function ChallengesPage({ requested }: { requested: string | null }) {
  const challenge = getChallenge(requested);
  return challenge ? <ChallengeView challenge={challenge} /> : <ChallengeList />;
}

function ChallengeList() {
  const { events } = useProgress();
  const { attempted, completed } = useMemo(() => summarizeProgress(events), [events]);
  const [area, setArea] = useState("");
  const [level, setLevel] = useState("");
  const [state, setState] = useState("");
  const stateOf = (c: Challenge): ChallengeState =>
    completed.has(c.id) ? "solved" : attempted.has(c.id) ? "tried" : "new";
  const shown = CHALLENGES.filter(
    (c) =>
      (!area || c.category === area) &&
      (!level || c.difficulty === level) &&
      (!state || stateOf(c) === state),
  );
  const solved = CHALLENGES.filter((c) => completed.has(c.id)).length;
  const filter = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: readonly (readonly [string, string])[],
  ) => (
    <label className="space-y-1 text-sm font-medium">
      <span className="block">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(INPUT_CLASS, "h-9 font-sans")}
      >
        <option value="">All</option>
        {options.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <PageHeader title="Challenges">
        <p>
          {CHALLENGES.length} problems. Most of them generate their data, so you can solve them
          again with other numbers. Every valid answer is accepted. You have solved {solved} so far.
        </p>
      </PageHeader>
      <div className="mb-5 flex flex-wrap gap-4">
        {filter(
          "Area",
          area,
          setArea,
          AREAS.map((a) => [a, a]),
        )}
        {filter(
          "Difficulty",
          level,
          setLevel,
          LEVELS.map((l) => [l, l]),
        )}
        {filter(
          "Progress",
          state,
          setState,
          Object.entries(STATES).map(([id, { label }]) => [id, label]),
        )}
      </div>
      <p role="status" className="mb-3 text-sm text-muted">
        {shown.length === 1 ? "1 challenge" : `${shown.length} challenges`}
      </p>
      <ul className="grid gap-3 pb-14 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => {
          const { label, icon: Icon } = STATES[stateOf(c)];
          return (
            <li
              key={c.id}
              className="relative flex gap-3 rounded-xl border bg-surface p-4 transition-colors hover:border-muted/70"
            >
              <Icon
                role="img"
                aria-label={label}
                className={cx(
                  "mt-1 size-4 shrink-0",
                  completed.has(c.id) ? "text-primary" : "text-muted",
                )}
              />
              <div className="min-w-0">
                <h2 className="font-semibold">
                  <Link
                    href={`/challenges?id=${c.id}`}
                    className="rounded after:absolute after:inset-0"
                  >
                    {c.title}
                  </Link>
                </h2>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{c.objective}</p>
                <p className="mt-2 text-xs text-muted">
                  {c.category}, {c.difficulty.toLowerCase()}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ChallengeView({ challenge }: { challenge: Challenge }) {
  const [seed, setSeed] = useState(1);
  const at = CHALLENGES.indexOf(challenge);
  const next = CHALLENGES[(at + 1) % CHALLENGES.length] ?? challenge;
  return (
    <>
      <div className="pt-6">
        <Link
          href="/challenges"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All challenges
        </Link>
      </div>
      <header className="pt-4 pb-5">
        <h1 className="text-3xl font-semibold tracking-tight">{challenge.title}</h1>
        <p className="mt-1.5 text-muted">{challenge.objective}</p>
        <p className="mt-1 text-sm text-muted">
          {challenge.category}, {challenge.difficulty.toLowerCase()}
        </p>
      </header>
      <ChallengeRound
        key={seed}
        challenge={challenge}
        seed={seed}
        onNewData={() => setSeed(seed + 1)}
      />
      <div className="flex flex-wrap items-baseline justify-between gap-4 py-10 text-sm">
        <p className="text-muted">
          Related:{" "}
          {challenge.related.map((id, i) => (
            <span key={id}>
              {i > 0 && ", "}
              <Link href={getEntry(id).href} className="font-medium text-secondary hover:underline">
                {getEntry(id).name}
              </Link>
            </span>
          ))}
        </p>
        <Link
          href={`/challenges?id=${next.id}`}
          className="font-medium text-secondary hover:underline"
        >
          Next challenge: {next.title}
        </Link>
      </div>
    </>
  );
}

function ChallengeRound({
  challenge,
  seed,
  onNewData,
}: {
  challenge: Challenge;
  seed: number;
  onNewData: () => void;
}) {
  const instance = useMemo(() => challenge.create(seed), [challenge, seed]);
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState<readonly string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"open" | "solved" | "shown">("open");
  const isOpen = outcome === "open";

  const log = (isCorrect: boolean, wasRevealed: boolean) =>
    logActivity({
      kind: "challenge",
      subject: challenge.id,
      category: challenge.category,
      isCorrect,
      hints,
      wasRevealed,
    });
  const answer = (given: string) => {
    const result = instance.check(given);
    setMessage(result.message);
    setTries((t) => [...t, given]);
    if (result.isCorrect) setOutcome("solved");
    log(result.isCorrect, false);
  };
  const solution =
    instance.options?.find((o) => o.value === instance.solution)?.label ?? instance.solution;
  // Changing typed data is easy, so challenges that ask for an input need no new data.
  const hasData = instance.views.length > 0;

  return (
    <div className={cx("grid gap-4", hasData && "lg:grid-cols-[minmax(0,1fr)_26rem]")}>
      {hasData && (
        <section
          aria-label="Data"
          className={cx(STAGE, "self-start overflow-hidden rounded-xl border")}
        >
          <FigureViews figure={instance} />
        </section>
      )}
      <section
        aria-label="Task"
        className="max-w-3xl space-y-4 self-start rounded-xl border bg-surface p-4"
      >
        <h2 className="text-lg leading-snug font-semibold">{instance.statement}</h2>
        {isOpen ? (
          <>
            <AnswerForm
              options={instance.options ?? null}
              isNumber={instance.kind === "number"}
              rejected={tries}
              onAnswer={answer}
              {...(instance.format && { format: instance.format })}
            />
            {message && (
              <Feedback key={tries.length} isCorrect={false}>
                {message}
              </Feedback>
            )}
            <HelpBar
              hints={instance.hints}
              shown={hints}
              onHint={() => setHints(hints + 1)}
              revealLabel="Show the solution"
              onReveal={() => {
                setOutcome("shown");
                log(false, true);
              }}
            />
          </>
        ) : (
          <>
            {outcome === "solved" ? (
              <Feedback isCorrect>{message ?? ""}</Feedback>
            ) : (
              <p role="status" data-solution className="leading-relaxed">
                <span className="font-semibold">A solution: </span>
                {solution}
              </p>
            )}
            <p className="text-sm leading-relaxed text-muted">{instance.explanation}</p>
            {outcome === "solved" && (
              <p className="text-sm text-muted">
                {tries.length === 1 ? "Solved at the first attempt" : `${tries.length} attempts`},{" "}
                {hints === 1 ? "1 hint" : `${hints} hints`}.
              </p>
            )}
            <Button icon={Dices} variant="primary" onClick={onNewData}>
              {hasData ? "Try it with new data" : "Try it again"}
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
