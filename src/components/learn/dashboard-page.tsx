"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Download, FileUp, Trash2 } from "lucide-react";
import { getEntry, isAlgorithmId, shortNameOf } from "@/algorithms/catalog";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useProgress } from "@/hooks/use-progress";
import { useFavorites, useRecents } from "@/hooks/use-stored-ids";
import { mergeActivity, resetActivity } from "@/learning/activity";
import { AREAS } from "@/learning/areas";
import { CHALLENGES, getChallenge } from "@/learning/challenges";
import {
  accuracy,
  exportProgress,
  importProgress,
  suggestAreas,
  summarizeProgress,
  type ProgressEvent,
  type Score,
} from "@/learning/progress";
import { download, readTextFile } from "@/storage/files";
import type { AlgorithmId } from "@/types/algorithm";

const DAYS_SHOWN = 10;
const RECENT_SHOWN = 8;
const percent = (score: Score) => {
  const share = accuracy(score);
  return share === null ? "–" : `${Math.round(share * 100)}%`;
};
const nameOf = (id: string) => (isAlgorithmId(id) ? getEntry(id).name : id);

/** What an event was about, and where to continue with it. */
function describe(e: ProgressEvent): { text: string; outcome: string; href: string } {
  switch (e.kind) {
    case "challenge":
      return {
        text: `Challenge: ${getChallenge(e.subject)?.title ?? e.subject}`,
        outcome: e.wasRevealed ? "solution shown" : e.isCorrect ? "correct" : "not correct",
        href: `/challenges?id=${encodeURIComponent(e.subject)}`,
      };
    case "prediction":
      return {
        text: `Prediction: ${nameOf(e.subject)}`,
        outcome: e.isCorrect ? "correct" : "not correct",
        href: `/practice?algorithm=${encodeURIComponent(e.subject)}`,
      };
    case "manual":
      return {
        text: `Manual execution: ${nameOf(e.subject)}`,
        outcome: e.wasRevealed
          ? "with help"
          : `${e.mistakes} ${e.mistakes === 1 ? "mistake" : "mistakes"}`,
        href: `/practice?mode=manual&algorithm=${encodeURIComponent(e.subject)}`,
      };
    case "counterexample": {
      const [problem = "", strategy = ""] = e.subject.split("/");
      return {
        text: "Counterexample found",
        outcome: problem.replaceAll("-", " "),
        href: `/counterexamples?problem=${encodeURIComponent(problem)}&strategy=${encodeURIComponent(strategy)}`,
      };
    }
    case "benchmark":
      return {
        text: "Benchmark completed",
        outcome: e.subject.replaceAll("-", " "),
        href: "/benchmark",
      };
    case "execution":
      return {
        text: `Visualization: ${nameOf(e.subject)}`,
        outcome: "followed to the end",
        href: isAlgorithmId(e.subject) ? getEntry(e.subject).href : "/algorithms",
      };
  }
}

export function DashboardPage() {
  const { events, status, isPersistent, problem } = useProgress();
  const overview = useMemo(() => summarizeProgress(events), [events]);
  const favorites = useFavorites();
  const recents = useRecents();
  const isEmpty = events.length === 0;
  const recent = useMemo(
    () => [...events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, RECENT_SHOWN),
    [events],
  );
  const last = overview.lastPractice && describe(overview.lastPractice);

  return (
    <>
      <PageHeader title="Dashboard">
        <p>
          {isPersistent
            ? "Your progress is stored in this browser only. Nobody else can see it, and it does not follow you to another device. Export it to keep a copy."
            : "This browser does not allow storage here, for example in a private window. Your progress lasts until you close this tab."}
        </p>
      </PageHeader>
      {problem && (
        <p role="alert" className="mb-4 rounded-lg border border-(--bad-stroke) p-3 text-sm">
          {problem}
        </p>
      )}
      {status === "loading" ? (
        <p className="pb-14 text-muted">Reading your progress…</p>
      ) : (
        <div data-dashboard className="space-y-4 pb-14">
          {isEmpty ? (
            <section className="rounded-xl border border-dashed p-6">
              <h2 className="font-semibold">Nothing here yet</h2>
              <p className="mt-1 max-w-[65ch] leading-relaxed text-muted">
                Answer a prediction, carry out an algorithm by hand or solve a challenge. Your
                results will show up here.
              </p>
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-medium text-secondary">
                <Link href="/practice" className="hover:underline">
                  Start practicing
                </Link>
                <Link href="/challenges" className="hover:underline">
                  Browse challenges
                </Link>
              </p>
            </section>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-line sm:grid-cols-4">
                <Stat label="Challenges solved">
                  {overview.completed.size} of {CHALLENGES.length}
                </Stat>
                <Stat label="Answers correct">
                  {percent(overview.overall)}
                  <span className="text-sm font-normal text-muted">
                    {" "}
                    of {overview.overall.total}
                  </span>
                </Stat>
                <Stat label="Algorithms practiced">{overview.practiced.size}</Stat>
                <Stat label="Hints used">{overview.hints}</Stat>
                <Stat label="Challenges tried">{overview.attempted.size}</Stat>
                <Stat label="Manual runs finished">{overview.manualRuns}</Stat>
                <Stat label="Counterexamples found">{overview.counterexamples}</Stat>
                <Stat label="Benchmarks completed">{overview.benchmarks}</Stat>
              </dl>
              {last && overview.lastPractice && (
                <p className="text-sm">
                  Last practice on {formatDate(overview.lastPractice.at)}.{" "}
                  <Link href={last.href} className="font-medium text-secondary hover:underline">
                    Continue with {last.text}
                  </Link>
                </p>
              )}
              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Accuracy by area">
                  <AccuracyTable
                    rowName="Area"
                    rows={AREAS.flatMap((area) => {
                      const score = overview.byCategory.get(area);
                      return score ? [{ name: area, score }] : [];
                    })}
                  />
                </Panel>
                <Panel title="Accuracy by day">
                  <AccuracyTable
                    rowName="Day"
                    rows={overview.days
                      .slice(-DAYS_SHOWN)
                      .map(({ day, score }) => ({ name: day, score }))}
                  />
                </Panel>
                <Panel title="Where to go next">
                  <ul className="space-y-2 text-sm leading-relaxed">
                    {suggestAreas(overview, AREAS).map(({ category, reason }) => (
                      <li key={category}>
                        <span className="font-medium">{category}. </span>
                        <span className="text-muted">{reason}</span>
                      </li>
                    ))}
                  </ul>
                  {overview.open.length > 0 && (
                    <>
                      <h3 className="mt-4 text-sm font-semibold">Try again</h3>
                      <ul className="mt-1.5 space-y-1 text-sm">
                        {overview.open.flatMap((id) => {
                          const challenge = getChallenge(id);
                          return challenge ? (
                            <li key={id}>
                              <Link
                                href={`/challenges?id=${id}`}
                                className="font-medium text-secondary hover:underline"
                              >
                                {challenge.title}
                              </Link>
                              <span className="text-muted">, {challenge.objective}</span>
                            </li>
                          ) : (
                            []
                          );
                        })}
                      </ul>
                    </>
                  )}
                </Panel>
                <Panel title="Recent activity">
                  <ul className="space-y-1.5 text-sm">
                    {recent.map((e) => {
                      const { text, outcome, href } = describe(e);
                      return (
                        <li key={e.id} className="flex flex-wrap justify-between gap-x-4">
                          <span>
                            <Link
                              href={href}
                              className="font-medium text-secondary hover:underline"
                            >
                              {text}
                            </Link>
                            <span className="text-muted">, {outcome}</span>
                          </span>
                          <span className="text-muted tabular-nums">{formatDate(e.at)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </Panel>
              </div>
            </>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Recently opened">
              <AlgorithmLinks ids={recents} empty="Algorithms you open will appear here." />
            </Panel>
            <Panel title="Favorites">
              <AlgorithmLinks
                ids={favorites}
                empty="Mark an algorithm with the star to keep it here."
              />
            </Panel>
          </div>
          <DataPanel events={events} />
        </div>
      )}
    </>
  );
}

const formatDate = (at: string) =>
  new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse justify-end bg-surface px-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight">{children}</dd>
    </div>
  );
}

function AccuracyTable({
  rowName,
  rows,
}: {
  rowName: string;
  rows: readonly { name: string; score: Score }[];
}) {
  if (rows.length === 0)
    return <p className="text-sm text-muted">No predictions or challenges answered yet.</p>;
  return (
    <table className="w-full text-left text-sm">
      <thead className="sr-only">
        <tr>
          <th scope="col">{rowName}</th>
          <th scope="col">Share of correct answers</th>
          <th scope="col">Correct answers</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ name, score }) => (
          <tr key={name}>
            <th scope="row" className="py-1 pr-3 font-normal whitespace-nowrap">
              {name}
            </th>
            <td className="w-full py-1">
              <div className="h-2.5 rounded-sm bg-raised" aria-hidden="true">
                <div
                  className="h-full rounded-sm bg-secondary"
                  style={{ width: `${(accuracy(score) ?? 0) * 100}%` }}
                />
              </div>
              <span className="sr-only">{percent(score)}</span>
            </td>
            <td className="py-1 pl-3 text-right whitespace-nowrap text-muted tabular-nums">
              {score.correct} of {score.total}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AlgorithmLinks({ ids, empty }: { ids: readonly AlgorithmId[]; empty: string }) {
  if (ids.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-2 text-sm">
      {ids.map((id) => (
        <li key={id}>
          <Link
            href={getEntry(id).href}
            className="inline-block rounded-md border px-2.5 py-1 font-medium hover:bg-raised"
          >
            {shortNameOf(getEntry(id))}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DataPanel({ events }: { events: readonly ProgressEvent[] }) {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const upload = async (selected: File | undefined) => {
    if (!selected) return;
    try {
      const imported = importProgress(await readTextFile(selected));
      await mergeActivity(imported);
      setMessage(
        `${imported.length} results were read. Results you already had were not duplicated.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The file could not be read.");
    }
  };
  return (
    <Panel title="Your data">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          icon={Download}
          disabled={events.length === 0}
          onClick={() =>
            download("algoscope-progress.json", exportProgress(events), "application/json")
          }
        >
          Export progress
        </Button>
        <Button icon={FileUp} onClick={() => file.current?.click()}>
          Import progress
        </Button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          aria-label="Progress file"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {isAsking ? (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            Delete all progress in this browser?
            <Button
              variant="primary"
              onClick={() => {
                void resetActivity();
                setIsAsking(false);
                setMessage("Your progress has been deleted.");
              }}
            >
              Yes, delete it
            </Button>
            <Button onClick={() => setIsAsking(false)}>Keep it</Button>
          </span>
        ) : (
          <Button icon={Trash2} disabled={events.length === 0} onClick={() => setIsAsking(true)}>
            Reset progress
          </Button>
        )}
      </div>
      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      )}
      <p className="mt-3 text-xs leading-relaxed text-muted">
        Resetting does not change favorites, recently opened algorithms or saved benchmarks.
      </p>
    </Panel>
  );
}
