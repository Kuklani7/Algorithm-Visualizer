"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { MotionConfig } from "motion/react";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { getGroup, GROUPS, PRESETS, RELATIONS, type ComparisonGroup } from "@/compare/groups";
import { groupDefaults, relations, runLane, summarize, type LaneRun } from "@/compare/run";
import { SYNC_MODES } from "@/compare/sync";
import { Transport } from "@/components/controls/transport";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { InputEditor } from "@/components/inputs/input-editor";
import { PageHeader } from "@/components/layout/page-header";
import { SessionActions, SharedSessionNotice } from "@/components/share/session-actions";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { useSharedSession } from "@/hooks/use-shared-session";
import { useSyncedPlayback } from "@/hooks/use-synced-playback";
import { SESSION_VERSION, type SessionOf } from "@/session/schema";
import { parseValues, SessionError } from "@/session/values";
import type { Values } from "@/types/input";
import { cx, formatList } from "@/utils/format";
import { LanePanel } from "./lane-panel";

const MAX_LANES = 4;
const CATEGORY_NAMES = [...new Set(GROUPS.map((g) => g.category))];

interface Selection {
  readonly preset: string | null;
  readonly group: ComparisonGroup;
  readonly lanes: readonly string[];
  readonly values: Values;
}

function fromPreset(id: string | null): Selection | null {
  const preset = PRESETS.find((p) => p.id === id);
  const group = preset && getGroup(preset.group);
  if (!preset || !group) return null;
  return {
    preset: preset.id,
    group,
    lanes: preset.lanes,
    values: { ...groupDefaults(group), ...preset.values },
  };
}
function fromGroup(group: ComparisonGroup): Selection {
  return {
    preset: null,
    group,
    lanes: group.lanes.slice(0, 2).map((l) => l.id),
    values: groupDefaults(group),
  };
}

function fromSession({ group: id, lanes, values }: SessionOf<"comparison">): Selection {
  const group = getGroup(id);
  if (!group) throw new SessionError("This comparison does not exist here.");
  const known = group.lanes.filter((l) => lanes.includes(l.id)).map((l) => l.id);
  if (known.length !== lanes.length || known.length < 2 || known.length > MAX_LANES)
    throw new SessionError("This comparison uses algorithms that do not exist here.");
  return { preset: null, group, lanes: known, values: parseValues(group.fields, values) };
}

export function ComparePage({ requested }: { requested: string | null }) {
  const [selection, setSelection] = useState<Selection>(() => {
    const [first] = GROUPS;
    if (!first) throw new Error("There is nothing to compare.");
    return fromPreset(requested) ?? fromPreset("merge-quick") ?? fromGroup(first);
  });
  const { group, lanes, values, preset } = selection;
  const update = (patch: Partial<Selection>) => setSelection((s) => ({ ...s, ...patch }));

  const clock = useRef(0);
  const [start, setStart] = useState({ key: 0, step: 0 });
  const shared = useSharedSession("comparison", ({ session }) => {
    setSelection(fromSession(session));
    setStart(({ key }) => ({ key: key + 1, step: session.step ?? 0 }));
  });
  const runs = useMemo(
    () => group.lanes.filter((l) => lanes.includes(l.id)).map((l) => runLane(group, l, values)),
    [group, lanes, values],
  );

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader title="Compare algorithms">
        <p>
          Run two to four algorithms on the same input and watch them side by side. Each one gets
          its own copy of the input.
        </p>
        <div className="mt-4">
          <SessionActions
            title={group.name}
            getSession={() => ({
              v: SESSION_VERSION,
              kind: "comparison",
              group: group.id,
              lanes: [...lanes],
              values,
              step: clock.current,
            })}
          />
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
          <Panel title="Comparison">
            <div className="space-y-4 text-sm">
              <label className="block space-y-1 font-medium">
                <span>Suggested comparison</span>
                <select
                  value={preset ?? ""}
                  onChange={(e) => {
                    const next = fromPreset(e.target.value);
                    if (next) setSelection(next);
                  }}
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans")}
                >
                  {preset === null && <option value="">Your own selection</option>}
                  {CATEGORY_NAMES.map((category) => (
                    <optgroup key={category} label={category}>
                      {PRESETS.filter((p) => getGroup(p.group)?.category === category).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 font-medium">
                <span>Problem</span>
                <select
                  value={group.id}
                  onChange={(e) => {
                    const next = getGroup(e.target.value);
                    if (next) setSelection(fromGroup(next));
                  }}
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans")}
                >
                  {GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset>
                <legend className="font-medium">Algorithms, 2 to {MAX_LANES}</legend>
                <div className="mt-1.5 space-y-1.5">
                  {group.lanes.map((l) => {
                    const isOn = lanes.includes(l.id);
                    return (
                      <label key={l.id} className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={isOn}
                          disabled={isOn ? lanes.length <= 2 : lanes.length >= MAX_LANES}
                          onChange={() =>
                            update({
                              preset: null,
                              lanes: isOn ? lanes.filter((id) => id !== l.id) : [...lanes, l.id],
                            })
                          }
                          className="mt-0.5 size-4 shrink-0 accent-primary"
                        />
                        {l.name}
                      </label>
                    );
                  })}
                </div>
                {group.lanes.length > 2 && (
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    To swap one, clear it first when {MAX_LANES} are selected, or add the new one
                    first when only 2 are.
                  </p>
                )}
              </fieldset>
            </div>
          </Panel>
          <Panel title="Shared input">
            <InputEditor
              key={`${preset}-${group.id}-${start.key}`}
              fields={group.fields}
              values={values}
              onChange={(patch) => update({ values: { ...values, ...patch } })}
            />
            <Button
              icon={RotateCcw}
              className="mt-4 w-full"
              onClick={() =>
                update({ values: fromPreset(preset)?.values ?? fromGroup(group).values })
              }
            >
              Reset input
            </Button>
          </Panel>
        </aside>
        <Comparison
          key={start.key}
          group={group}
          runs={runs}
          values={values}
          start={start.step}
          clockRef={clock}
        />
      </div>
    </MotionConfig>
  );
}

function Comparison({
  group,
  runs,
  values,
  start,
  clockRef,
}: {
  group: ComparisonGroup;
  runs: readonly LaneRun[];
  values: Values;
  start: number;
  /** Receives the position of the shared clock, so that it can be saved. */
  clockRef: RefObject<number>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(ref);
  const [expanded, setExpanded] = useState<string | null>(null);
  const lengths = useMemo(() => runs.map((r) => r.history.length), [runs]);
  const playback = useSyncedPlayback(runs, lengths, start);
  useEffect(() => {
    clockRef.current = playback.state.clock;
  }, [clockRef, playback.state.clock]);
  const { mode } = playback.state;
  const isIndependent = mode === "independent";
  const shown = runs.some((r) => r.lane.id === expanded) ? expanded : null;
  const isDone = runs.every((r, i) => (playback.positions[i] ?? 0) >= r.history.length - 1);

  return (
    <div
      ref={ref}
      className={cx(
        "min-w-0 space-y-4",
        isFullscreen && "fixed inset-0 z-50 overflow-y-auto bg-bg p-4",
      )}
    >
      <section
        aria-label="Shared playback"
        className={cx(
          "sticky z-20 rounded-xl border bg-surface",
          isFullscreen ? "top-0" : "sm:top-14",
          !isFullscreen && "max-sm:static",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
          <SegmentedControl
            label="Synchronization"
            value={mode}
            options={SYNC_MODES}
            onChange={playback.setMode}
          />
          <Button icon={isFullscreen ? Minimize2 : Maximize2} onClick={toggleFullscreen}>
            {isFullscreen ? "Leave fullscreen" : "Fullscreen"}
          </Button>
        </div>
        {!isIndependent && (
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
        )}
      </section>
      <p className="text-sm leading-relaxed text-muted">
        {SYNC_MODES.find((m) => m.value === mode)?.help}
      </p>

      <div className={cx("grid gap-4", !shown && "md:grid-cols-2")}>
        {runs.map((run, i) => (
          // Hidden panels stay mounted, so their own timers and speeds survive.
          <div
            key={run.lane.id}
            className={cx("grid min-w-0", shown && shown !== run.lane.id && "hidden")}
          >
            <LanePanel
              run={run}
              lane={i}
              playback={playback}
              isExpanded={shown === run.lane.id}
              onExpand={() => setExpanded(shown ? null : run.lane.id)}
            />
          </div>
        ))}
      </div>

      <Panel title="Counted operations">
        <div className="overflow-x-auto">
          <table className="w-full min-w-md text-left text-sm">
            <thead>
              <tr className="border-b text-muted">
                <th scope="col" className="py-1.5 pr-4 font-medium">
                  At the current step
                </th>
                {runs.map((r) => (
                  <th key={r.lane.id} scope="col" className="py-1.5 pr-4 font-medium">
                    {r.lane.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {group.metrics.map((metric, m) =>
                runs.some((r) => r.metrics[m]) ? (
                  <tr key={metric.id} className="border-b last:border-0">
                    <th scope="row" className="py-1.5 pr-4 font-normal">
                      {metric.label}
                    </th>
                    {runs.map((r, i) => {
                      const series = r.metrics[m];
                      return (
                        <td key={r.lane.id} className="py-1.5 pr-4 font-mono">
                          {series ? (
                            <>
                              {series[playback.positions[i] ?? 0]}
                              <span className="text-muted"> of {series.at(-1)}</span>
                            </>
                          ) : (
                            <span className="font-sans text-muted">not used</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ) : null,
              )}
              <tr>
                <th scope="row" className="py-1.5 pr-4 font-normal">
                  Explained steps
                </th>
                {runs.map((r, i) => (
                  <td key={r.lane.id} className="py-1.5 pr-4 font-mono">
                    {r.history.length === 0 ? 0 : (playback.positions[i] ?? 0) + 1}
                    <span className="text-muted"> of {r.history.length}</span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-[85ch] text-sm leading-relaxed text-muted">
          These are operations counted while the algorithms ran, not times. The speed of the
          animation says nothing about running time. To measure time, use the{" "}
          <Link href="/benchmark" className="font-medium text-secondary hover:underline">
            benchmark
          </Link>
          .
        </p>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="What to expect">
          <ul className="space-y-3 text-sm leading-relaxed">
            {relations(
              group,
              runs.map((r) => r.lane),
              values,
            ).map((note) => (
              <li key={note.text}>
                <p className="font-semibold">
                  {RELATIONS[note.kind]}
                  {runs.length > 2 && (
                    <span className="font-normal text-muted">
                      , for example {formatList(note.names)}
                    </span>
                  )}
                </p>
                <p className="text-muted">{note.text}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Summary of the run">
          {isDone ? (
            <ul data-summary className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              {summarize(group, runs).map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm leading-relaxed text-muted">
              The summary appears when every algorithm has finished. Play to the end or use Jump to
              end.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
