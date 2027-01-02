"use client";

import { useRef, useState } from "react";
import { FileUp, Pencil, RefreshCw, Trash2 } from "lucide-react";
import {
  canRerun,
  comparisonProblem,
  importExperiment,
  MAX_NAME_LENGTH,
  rowsOf,
  type Experiment,
} from "@/benchmark/experiment";
import { formatCount, formatTime } from "@/components/charts/chart";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Panel } from "@/components/ui/panel";
import type { useExperiments } from "@/hooks/use-experiments";
import { readTextFile } from "@/storage/files";
import { cx } from "@/utils/format";
import { axisOf } from "./results";

interface HistoryProps {
  store: ReturnType<typeof useExperiments>;
  shown: Experiment | null;
  isRunning: boolean;
  onOpen: (experiment: Experiment) => void;
  onRerun: (experiment: Experiment) => void;
}

export function History({ store, shown, isRunning, onOpen, onRerun }: HistoryProps) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [isClearing, setClearing] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { experiments } = store;
  const compared = experiments.find((e) => e.id === other && e.id !== shown?.id);

  const load = async (selected: File | undefined) => {
    if (!selected) return;
    try {
      // A new id keeps an import from replacing an experiment that is already saved.
      const experiment = {
        ...importExperiment(await readTextFile(selected)),
        id: crypto.randomUUID(),
      };
      if (await store.save(experiment)) {
        onOpen(experiment);
        setNotice(`Imported ${experiment.name}.`);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The file could not be read.");
    }
  };

  return (
    <Panel
      title={`Saved experiments (${experiments.length})`}
      actions={
        <div className="flex flex-wrap gap-2">
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            aria-label="Experiment file"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              void load(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <Button icon={FileUp} disabled={isRunning} onClick={() => file.current?.click()}>
            Import JSON
          </Button>
          {experiments.length > 0 &&
            (isClearing ? (
              <>
                <Button
                  icon={Trash2}
                  onClick={() => {
                    void store.clear();
                    setClearing(false);
                  }}
                >
                  Delete all {experiments.length}
                </Button>
                <Button onClick={() => setClearing(false)}>Keep them</Button>
              </>
            ) : (
              <Button icon={Trash2} onClick={() => setClearing(true)}>
                Clear
              </Button>
            ))}
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-muted">
        {store.isPersistent
          ? "Finished experiments are saved in this browser only. Nothing is uploaded."
          : "This browser does not offer local storage here, so experiments are kept only until you leave. Export what you want to keep."}
        {store.unreadable > 0 &&
          ` ${store.unreadable} saved ${store.unreadable === 1 ? "entry is" : "entries are"} from another version and cannot be shown.`}
      </p>
      {(store.problem ?? notice) && (
        <p role="alert" className="mt-2 text-sm font-medium text-highlight">
          {store.problem ?? notice}
        </p>
      )}
      <ul className="mt-3 divide-y">
        {experiments.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            {renaming === e.id ? (
              <form
                className="flex min-w-0 flex-1 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = new FormData(event.currentTarget).get("name");
                  void store.rename(e, typeof name === "string" ? name : e.name);
                  setRenaming(null);
                }}
              >
                <input
                  name="name"
                  defaultValue={e.name}
                  maxLength={MAX_NAME_LENGTH}
                  aria-label="Name of the experiment"
                  autoFocus
                  className={cx(INPUT_CLASS, "min-w-0 flex-1 font-sans")}
                />
                <Button type="submit" variant="primary">
                  Save
                </Button>
              </form>
            ) : (
              <button
                type="button"
                disabled={isRunning}
                onClick={() => onOpen(e)}
                aria-current={shown?.id === e.id || undefined}
                className={cx(
                  "min-w-0 flex-1 rounded px-1 py-1 text-left break-words hover:underline",
                  shown?.id === e.id && "font-semibold",
                )}
              >
                {e.name}
                <span className="block text-xs font-normal text-muted">
                  {e.config.cores.length} algorithms, {e.config.trials} trials, seed {e.config.seed}
                </span>
              </button>
            )}
            <IconButton
              icon={RefreshCw}
              label={`Run ${e.name} again`}
              hint="Run again"
              disabled={isRunning || !canRerun(e)}
              onClick={() => onRerun(e)}
            />
            <IconButton
              icon={Pencil}
              label={`Rename ${e.name}`}
              hint="Rename"
              onClick={() => setRenaming(renaming === e.id ? null : e.id)}
            />
            <IconButton
              icon={Trash2}
              label={`Delete ${e.name}`}
              hint="Delete"
              onClick={() => void store.remove(e.id)}
              tooltip={{ align: "end" }}
            />
          </li>
        ))}
      </ul>
      {shown && experiments.some((e) => e.id !== shown.id) && (
        <div className="mt-3 border-t pt-3">
          <label className="flex flex-wrap items-center gap-2 text-sm">
            Compare the experiment on screen with
            <select
              value={compared?.id ?? ""}
              onChange={(e) => setOther(e.target.value || null)}
              className={cx(INPUT_CLASS, "max-w-full min-w-0 font-sans")}
            >
              <option value="">Choose one</option>
              {experiments
                .filter((e) => e.id !== shown.id)
                .map((e) => (
                  <option key={e.id} value={e.id} disabled={comparisonProblem(shown, e) !== null}>
                    {e.name}
                  </option>
                ))}
            </select>
          </label>
          <p className="mt-1 text-xs text-muted">
            Only experiments on the same problem and the same kind of data can be chosen.
          </p>
          {compared && <ExperimentComparison a={shown} b={compared} />}
        </div>
      )}
    </Panel>
  );
}

function ExperimentComparison({ a, b }: { a: Experiment; b: Experiment }) {
  const axis = axisOf(a);
  const others = rowsOf(b);
  const pairs = rowsOf(a).flatMap((row) => {
    const match = others.find(
      (o) => o.core === row.core && axisOf(b).valueOf(o) === axis.valueOf(row),
    );
    return match?.statistics && row.statistics
      ? [{ row, match, ratio: row.statistics.median / match.statistics.median }]
      : [];
  });
  if (pairs.length === 0)
    return (
      <p className="mt-3 text-sm text-muted">
        They have no algorithm and {axis.name} in common, so there is nothing to compare.
      </p>
    );
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="text-muted">
          <tr className="border-b">
            {["Algorithm", axis.label, "On screen", "Other", "On screen / other"].map((h) => (
              <th key={h} scope="col" className="py-1.5 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {pairs.map(({ row, match, ratio }) => (
            <tr key={`${row.core}-${row.measurement.point}`} className="border-b last:border-0">
              <th scope="row" className="py-1.5 pr-4 font-normal">
                {row.name}
              </th>
              <td className="py-1.5 pr-4">{axis.format(axis.valueOf(row))}</td>
              <td className="py-1.5 pr-4">{formatTime(row.statistics?.median ?? 0)}</td>
              <td className="py-1.5 pr-4">{formatTime(match.statistics?.median ?? 0)}</td>
              <td className="py-1.5 pr-4">
                {row.isReliable && match.isReliable ? `${formatCount(ratio)}×` : "not reliable"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
