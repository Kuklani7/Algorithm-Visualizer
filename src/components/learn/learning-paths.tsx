"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Circle, CircleCheck } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { PageHeader } from "@/components/layout/page-header";
import { useProgress } from "@/hooks/use-progress";
import { getPath, isTaskDone, PATHS, pathProgress, suggestPath, type Task } from "@/learning/paths";
import { summarizeProgress } from "@/learning/progress";
import { cx } from "@/utils/format";

/** Names that would otherwise need every challenge and problem on this page. */
export interface TaskNames {
  readonly challenges: Readonly<Record<string, string>>;
  readonly problems: Readonly<Record<string, string>>;
}

const LINK = "font-medium text-secondary hover:underline";

function useDone() {
  const { events, status } = useProgress();
  return { done: useMemo(() => summarizeProgress(events), [events]), isReady: status === "ready" };
}

function Bar({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <progress
        aria-label="Progress"
        value={done}
        max={total}
        className="h-1.5 min-w-0 flex-1 accent-primary"
      />
      <span className="text-muted tabular-nums">
        {done} of {total}
      </span>
    </div>
  );
}

export function PathList() {
  const { done, isReady } = useDone();
  const next = suggestPath(done);
  const progress = next ? pathProgress(next, done) : null;
  const isStarted = (progress?.done ?? 0) > 0;
  return (
    <>
      <PageHeader title="Learning paths">
        <p>
          Each path puts visualizations, explanations and exercises in an order that builds up.
          Progress comes from what you have done in AlgoScope, and it stays in this browser.
        </p>
      </PageHeader>
      {isReady && next && progress && (
        <p className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-surface px-5 py-4">
          <span className="min-w-0 flex-1">
            <span className="text-muted">{isStarted ? "Continue with " : "Start with "}</span>
            <span className="font-semibold">{next.title}</span>
            {progress.next !== null && (
              <span className="text-muted">, {next.modules[progress.next]?.title}</span>
            )}
          </span>
          <Link
            href={`/learn/${next.id}#module-${(progress.next ?? 0) + 1}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary/85"
          >
            {isStarted ? "Continue" : "Start"}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </p>
      )}
      <ol className="grid gap-x-12 pb-16 md:grid-cols-2">
        {PATHS.map((path, i) => {
          const p = pathProgress(path, done);
          return (
            <li key={path.id} className="border-t py-5">
              <h2 className="text-lg font-semibold">
                <span className="mr-2 font-normal text-muted tabular-nums">{i + 1}</span>
                <Link href={`/learn/${path.id}`} className="hover:text-secondary hover:underline">
                  {path.title}
                </Link>
              </h2>
              <p className="mt-1 mb-3 leading-relaxed text-muted">{path.description}</p>
              <Bar done={p.done} total={p.total} />
            </li>
          );
        })}
      </ol>
    </>
  );
}

function describe(task: Task, names: TaskNames): { href: string; label: string; kind: string } {
  switch (task.kind) {
    case "watch":
      return {
        kind: "Run to the end",
        label: getEntry(task.algorithm).name,
        href: getEntry(task.algorithm).href,
      };
    case "challenge":
      return {
        kind: "Solve",
        label: names.challenges[task.id] ?? task.id,
        href: `/challenges?id=${task.id}`,
      };
    case "predict":
      return {
        kind: "Predict the steps of",
        label: getEntry(task.algorithm).name,
        href: `/practice?algorithm=${task.algorithm}`,
      };
    case "manual":
      return {
        kind: "Carry out by hand",
        label: getEntry(task.algorithm).name,
        href: `/practice?mode=manual&algorithm=${task.algorithm}`,
      };
    case "counterexample":
      return {
        kind: "Find a counterexample",
        label: names.problems[task.problem] ?? task.problem,
        href: `/counterexamples?problem=${task.problem}`,
      };
    case "benchmark":
      return { kind: "Measure", label: "Run a benchmark", href: "/benchmark" };
  }
}

export function PathView({ id, names }: { id: string; names: TaskNames }) {
  const { done, isReady } = useDone();
  const path = getPath(id);
  if (!path) return null;
  const progress = pathProgress(path, done);
  const following = PATHS[PATHS.indexOf(path) + 1];
  return (
    <>
      <PageHeader title={path.title}>
        <p>{path.description}</p>
      </PageHeader>
      <div className="grid gap-x-12 gap-y-8 pb-16 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Bar done={progress.done} total={progress.total} />
          <section>
            <h2 className="font-semibold">What you will be able to do</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed text-muted marker:text-primary">
              {path.objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="font-semibold">Helpful before this</h2>
            {path.prerequisites.length === 0 ? (
              <p className="mt-1 text-muted">Nothing. Start here.</p>
            ) : (
              <ul className="mt-1.5 space-y-1">
                {path.prerequisites.map((p) => (
                  <li key={p}>
                    <Link href={`/learn/${p}`} className={LINK}>
                      {getPath(p)?.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <ol className="space-y-8">
          {path.modules.map((module, i) => {
            const isNext = isReady && progress.next === i;
            return (
              <li
                key={module.title}
                id={`module-${i + 1}`}
                className={cx(
                  "scroll-mt-20 border-l-2 pl-5",
                  isNext ? "border-l-primary" : "border-l-line",
                )}
              >
                <h2 className="text-xl font-semibold tracking-tight">{module.title}</h2>
                {isNext && progress.done > 0 && (
                  <p className="text-sm font-medium text-primary">Continue here</p>
                )}
                <p className="mt-1.5 max-w-[70ch] leading-relaxed text-muted">{module.text}</p>
                <ul className="mt-3 space-y-1.5">
                  {module.tasks.map((task) => {
                    const { href, label, kind } = describe(task, names);
                    const isDone = isTaskDone(task, done);
                    const Icon = isDone ? CircleCheck : Circle;
                    return (
                      <li key={href} className="flex items-start gap-2.5">
                        <Icon
                          className={cx(
                            "mt-1 size-4 shrink-0",
                            isDone ? "text-primary" : "text-muted",
                          )}
                          aria-hidden="true"
                        />
                        <span>
                          <span className="sr-only">{isDone ? "Done: " : "Open: "}</span>
                          <span className="text-muted">{kind} </span>
                          <Link href={href} className={LINK}>
                            {label}
                          </Link>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
          {following && (
            <li className="border-t pt-5">
              <Link href={`/learn/${following.id}`} className={LINK}>
                Next path: {following.title}
              </Link>
            </li>
          )}
        </ol>
      </div>
    </>
  );
}
