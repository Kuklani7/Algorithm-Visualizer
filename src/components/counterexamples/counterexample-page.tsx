"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import {
  BookmarkPlus,
  CircleCheck,
  Crosshair,
  Download,
  Shrink,
  TriangleAlert,
} from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import type { Lane } from "@/compare/groups";
import type { LaneRun } from "@/compare/run";
import { LanePanel } from "@/components/compare/lane-panel";
import { Transport } from "@/components/controls/transport";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { InputEditor } from "@/components/inputs/input-editor";
import { PageHeader } from "@/components/layout/page-header";
import { SessionActions, SharedSessionNotice } from "@/components/share/session-actions";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { showToast } from "@/components/ui/toast";
import { getProblem, PROBLEMS } from "@/counterexamples/problems";
import {
  inputFor,
  inputProblem,
  minimizeCounterexample,
  type Minimization,
} from "@/counterexamples/search";
import type { CounterexampleProblem, FlawedStrategy, Verdict } from "@/counterexamples/types";
import { execute } from "@/engine/execute";
import { useCounterexampleSearch } from "@/hooks/use-counterexample-search";
import { useSharedSession } from "@/hooks/use-shared-session";
import { useSyncedPlayback } from "@/hooks/use-synced-playback";
import { logActivity } from "@/learning/activity";
import { SESSION_VERSION, type SessionOf } from "@/session/schema";
import { parseValues, SessionError } from "@/session/values";
import { newRecord } from "@/storage/collection";
import { download, fileName } from "@/storage/files";
import { notes } from "@/storage/notes";
import type { GraphInput } from "@/types/graph";
import type { Values } from "@/types/input";
import { cx } from "@/utils/format";
import { autoLayout } from "@/utils/graph-layout";
import { SearchPanel } from "./search-panel";

interface Selection {
  readonly problem: CounterexampleProblem;
  readonly strategy: FlawedStrategy;
  readonly values: Values;
  readonly minimized: { readonly start: Values; readonly result: Minimization } | null;
}

/** Generated graphs lie on a circle. Arranging them makes them easier to read. */
function arranged(values: Values): Values {
  const input = values.graph as GraphInput | undefined;
  return input ? { ...values, graph: { ...input, graph: autoLayout(input.graph) } } : values;
}

function select(problem: CounterexampleProblem, strategyId?: string | null): Selection {
  const strategy = problem.strategies.find((s) => s.id === strategyId) ?? problem.strategies[0];
  if (!strategy) throw new Error(`${problem.id} has no strategy.`);
  const example = problem.examples.find((e) => !e.strategies || e.strategies.includes(strategy.id));
  return { problem, strategy, values: arranged(example?.values ?? {}), minimized: null };
}

function fromSession(session: SessionOf<"counterexample">): Selection {
  const problem = getProblem(session.problem);
  const strategy = problem?.strategies.find((s) => s.id === session.strategy);
  if (!problem || !strategy) throw new SessionError("This strategy does not exist here.");
  return {
    problem,
    strategy,
    values: parseValues(problem.fields, session.values),
    minimized: null,
  };
}

function laneRun(lane: Lane, values: Values): LaneRun {
  const input = inputFor(lane, values);
  return { lane, values: input, ...execute(lane.module, input), metrics: [], answer: null };
}

export function CounterexamplePage({
  requested,
}: {
  requested: { problem: string | null; strategy: string | null };
}) {
  const [selection, setSelection] = useState<Selection>(() => {
    const problem = PROBLEMS.find((p) => p.id === requested.problem) ?? PROBLEMS[0];
    if (!problem) throw new Error("There are no problems.");
    return select(problem, requested.strategy);
  });
  const { problem, strategy, values, minimized } = selection;
  const show = (next: Values) =>
    setSelection((s) => ({ ...s, values: arranged(next), minimized: null }));

  const search = useCounterexampleSearch(({ found }) => {
    const [first] = found;
    if (!first) return;
    show(first);
    logActivity({ kind: "counterexample", subject: `${problem.id}/${strategy.id}` });
  });
  const change = (next: Selection) => {
    search.reset();
    setSelection(next);
  };

  const [opened, setOpened] = useState(0);
  const shared = useSharedSession("counterexample", ({ session }) => {
    change(fromSession(session));
    setOpened((n) => n + 1);
  });
  const getSession = (): SessionOf<"counterexample"> => ({
    v: SESSION_VERSION,
    kind: "counterexample",
    problem: problem.id,
    strategy: strategy.id,
    values,
  });
  const keep = async () => {
    const isSaved = await notes.put({
      ...newRecord(),
      version: 1,
      kind: "counterexample",
      label: `${problem.title}: ${strategy.name}`.slice(0, 120),
      algorithm: null,
      step: null,
      text: problem.describe(values).slice(0, 2000),
      session: getSession(),
    });
    showToast(isSaved ? "Added to your notes." : (notes.get().problem ?? "Not saved."));
  };

  const invalid = useMemo(
    () => inputProblem(problem, strategy, values),
    [problem, strategy, values],
  );
  const verdict = useMemo(
    () => (invalid ? null : problem.judge(strategy.id, values)),
    [invalid, problem, strategy, values],
  );
  const isPerformance = problem.kind === "performance";

  const minimize = () => {
    const start = minimized?.start ?? values;
    const result = minimizeCounterexample(problem, strategy, start);
    setSelection((s) => ({ ...s, values: arranged(result.values), minimized: { start, result } }));
  };
  const save = () =>
    download(
      fileName(`counterexample ${problem.id} ${strategy.id}`, "json"),
      JSON.stringify(
        {
          app: "algoscope",
          kind: "counterexample",
          version: 1,
          problem: problem.id,
          strategy: strategy.id,
          reference: problem.reference.entry,
          description: problem.describe(values),
          input: values,
          verdict,
          ...(minimized && {
            original: minimized.start,
            locallyMinimal: minimized.result.isLocallyMinimal,
          }),
        },
        null,
        2,
      ),
      "application/json",
    );

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader title="Counterexamples">
        <p>
          Some strategies sound right and are wrong. Choose one, let the search find an input on
          which it fails, and see the decision that cannot be undone. Everything shown comes from
          running both sides on that input.
        </p>
        <div className="mt-4">
          <SessionActions title={`${problem.title}: ${strategy.name}`} getSession={getSession} />
        </div>
      </PageHeader>
      <SharedSessionNotice
        problem={shared.problem}
        opened={shared.opened}
        onReset={() => void shared.reapply()}
        onDismiss={shared.dismiss}
        className="mb-4 rounded-xl"
      />

      <div className="grid gap-4 pb-14 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside aria-label="Configuration" className="space-y-4">
          <Panel title="Strategy to test">
            <div className="space-y-4 text-sm">
              <label className="block space-y-1 font-medium">
                <span>Problem</span>
                <select
                  value={problem.id}
                  onChange={(e) => {
                    const next = PROBLEMS.find((p) => p.id === e.target.value);
                    if (next) change(select(next));
                  }}
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans")}
                >
                  {PROBLEMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 font-medium">
                <span>Flawed strategy</span>
                <select
                  value={strategy.id}
                  onChange={(e) => change(select(problem, e.target.value))}
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans")}
                >
                  {problem.strategies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <dl className="space-y-3 leading-relaxed">
                <div>
                  <dt className="font-medium">The idea</dt>
                  <dd className="text-muted">{strategy.idea}</dd>
                </div>
                <div>
                  <dt className="font-medium">Compared with</dt>
                  <dd className="text-muted">
                    <Link
                      href={getEntry(problem.reference.entry).href}
                      className="font-medium text-secondary hover:underline"
                    >
                      {problem.reference.name}
                    </Link>
                    . {problem.reference.why}
                  </dd>
                </div>
              </dl>
            </div>
          </Panel>
          <SearchPanel
            key={problem.id}
            problem={problem}
            strategy={strategy}
            search={search}
            shown={values}
            onShow={show}
          />
          <Panel title="Your own input">
            <InputEditor
              key={`${problem.id}-${strategy.id}-${opened}`}
              fields={problem.fields}
              values={values}
              onChange={(patch) =>
                setSelection((s) => ({ ...s, values: { ...s.values, ...patch }, minimized: null }))
              }
            />
          </Panel>
        </aside>

        <div className="min-w-0 space-y-4">
          <section
            aria-label="Result"
            className={cx(
              "flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-surface p-4",
              verdict && "border-(--bad-stroke)",
            )}
          >
            <div className="min-w-0 flex-1 basis-80">
              <h2 className="text-lg leading-snug font-semibold">{problem.question}</h2>
              <p data-verdict role="status" className="mt-1.5 flex items-start gap-2 font-medium">
                {verdict ? (
                  <TriangleAlert
                    className="mt-1 size-4 shrink-0 text-(--bad-stroke)"
                    aria-hidden="true"
                  />
                ) : (
                  <CircleCheck className="mt-1 size-4 shrink-0 text-muted" aria-hidden="true" />
                )}
                {invalid
                  ? `This input cannot be tested. ${invalid}`
                  : verdict
                    ? isPerformance
                      ? "Right answer, far too many comparisons. This input is a performance counterexample."
                      : "No. This input is a counterexample."
                    : "The strategy does well on this input. That does not prove that it always does."}
              </p>
              <p className="mt-2 font-mono text-[0.8rem] leading-relaxed break-words text-muted">
                {problem.describe(values)}
              </p>
            </div>
            {verdict && (
              <div className="flex flex-wrap gap-2">
                <Button icon={Shrink} onClick={minimize}>
                  Simplify input
                </Button>
                <Button icon={BookmarkPlus} onClick={() => void keep()}>
                  Keep in notes
                </Button>
                <Button icon={Download} onClick={save}>
                  Export JSON
                </Button>
              </div>
            )}
          </section>
          {minimized && <MinimizationPanel problem={problem} {...minimized} onShow={show} />}
          {!invalid && <Traces selection={selection} verdict={verdict} />}
        </div>
      </div>
    </MotionConfig>
  );
}

function MinimizationPanel({
  problem,
  start,
  result,
  onShow,
}: {
  problem: CounterexampleProblem;
  start: Values;
  result: Minimization;
  onShow: (values: Values) => void;
}) {
  return (
    <Panel
      title="Simplified input"
      actions={
        <Button variant="ghost" onClick={() => onShow(start)}>
          Back to the original
        </Button>
      }
    >
      <dl data-minimization className="grid gap-4 text-sm leading-relaxed sm:grid-cols-2">
        <div>
          <dt className="font-medium">Original, size {result.before}</dt>
          <dd className="font-mono text-[0.8rem] break-words text-muted">
            {problem.describe(start)}
          </dd>
        </div>
        <div>
          <dt className="font-medium">
            {result.isLocallyMinimal ? "Locally minimized" : "Simplified"}, size {result.after}
          </dt>
          <dd className="font-mono text-[0.8rem] break-words text-muted">
            {problem.describe(result.values)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 max-w-[85ch] text-sm leading-relaxed text-muted">
        {result.accepted === 0
          ? `None of the ${result.attempts} simpler inputs that were tried still fails.`
          : `${result.attempts} simpler inputs were tried, and ${result.accepted} of them replaced the one before. ${
              result.after < result.before
                ? `The size went from ${result.before} to ${result.after}.`
                : "The size stayed the same, but the numbers are smaller."
            }`}{" "}
        {result.isLocallyMinimal
          ? "No single removal or smaller number keeps the failure. A smaller counterexample of another shape may still exist."
          : "The limit of attempts was reached, so it may still be possible to simplify further."}
      </p>
    </Panel>
  );
}

function Traces({ selection, verdict }: { selection: Selection; verdict: Verdict | null }) {
  const { problem, strategy, values } = selection;
  const runs = useMemo(() => {
    const { entry, name, module, fixed } = problem.reference;
    const flawed: Lane = {
      ...strategy,
      isFlawed: true,
      ...(problem.kind === "performance" && { warning: "Can be quadratic" }),
    };
    const { time, space } = getEntry(entry);
    return [
      laneRun(flawed, values),
      laneRun({ id: "reference", name, module, entry, fixed, time, space }, values),
    ];
  }, [problem, strategy, values]);
  const lengths = useMemo(() => runs.map((r) => r.history.length), [runs]);
  const playback = useSyncedPlayback(runs, lengths);
  const step = verdict?.decision.step;

  return (
    <>
      <section
        aria-label="Shared playback"
        className="rounded-xl border bg-surface sm:sticky sm:top-14 sm:z-20"
      >
        <Transport
          index={playback.state.clock}
          total={playback.last + 1}
          isPlaying={playback.state.isPlaying}
          speed={playback.speed}
          onSeek={playback.seek}
          onToggle={playback.toggle}
          onRestart={playback.restart}
          onSpeed={playback.setSpeed}
        />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {runs.map((run, i) => (
          <LanePanel key={run.lane.id} run={run} lane={i} playback={playback} />
        ))}
      </div>
      {verdict && step !== undefined && (
        <Panel
          title={
            problem.kind === "performance" ? "Where the work comes from" : "Where it goes wrong"
          }
          actions={
            <Button icon={Crosshair} onClick={() => playback.seek(step)}>
              Jump to the decision
            </Button>
          }
        >
          <div className="grid gap-x-8 gap-y-4 text-sm leading-relaxed xl:grid-cols-2">
            <dl data-explanation className="space-y-3">
              <div>
                <dt className="font-medium">First decision that cannot be repaired</dt>
                <dd className="text-muted">
                  Step {step + 1}. {verdict.decision.text}
                </dd>
              </div>
              <div>
                <dt className="font-medium">Assumption that does not hold</dt>
                <dd className="text-muted">{strategy.assumption}</dd>
              </div>
              <div>
                <dt className="font-medium">Conclusion</dt>
                <dd className="text-muted">{strategy.conclusion}</dd>
              </div>
            </dl>
            <div>
              <table className="w-full text-left">
                <tbody>
                  {(
                    [
                      [strategy.name, verdict.flawed],
                      [problem.reference.name, verdict.reference],
                      ["Difference", verdict.difference],
                    ] as const
                  ).map(([name, value]) => (
                    <tr key={name} className="border-b align-top last:border-0">
                      <th scope="row" className="py-2 pr-4 font-medium">
                        {name}
                      </th>
                      <td className="py-2">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-muted">
                The two traces usually look different long before this point. That alone is not a
                mistake, because several ways can lead to the same quality. The decision named here
                was found by checking what could still be reached after it.
              </p>
            </div>
          </div>
        </Panel>
      )}
    </>
  );
}
