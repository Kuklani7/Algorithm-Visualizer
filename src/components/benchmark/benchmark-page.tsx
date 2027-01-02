"use client";

import { useMemo, useState } from "react";
import { FileJson, FileSpreadsheet, Play, Square } from "lucide-react";
import {
  configProblems,
  defaultConfig,
  estimateSeconds,
  formatDuration,
  pointsOf,
  type BenchmarkConfig,
  type PresetId,
} from "@/benchmark/config";
import { exportCsv, exportJson } from "@/benchmark/experiment";
import { getFamily } from "@/benchmark/families";
import { PageHeader } from "@/components/layout/page-header";
import { SessionActions, SharedSessionNotice } from "@/components/share/session-actions";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useBenchmark } from "@/hooks/use-benchmark";
import { useExperiments } from "@/hooks/use-experiments";
import { useSharedSession } from "@/hooks/use-shared-session";
import { logActivity } from "@/learning/activity";
import { SESSION_VERSION } from "@/session/schema";
import { SessionError } from "@/session/values";
import { download, fileName } from "@/storage/files";
import { Configuration } from "./configuration";
import { History } from "./history";
import { Results } from "./results";

const PREVIEW_SIZE = 200;

export function BenchmarkPage() {
  const [config, setConfig] = useState<BenchmarkConfig>(defaultConfig);
  const [preset, setPreset] = useState<PresetId | "custom">("quick");
  const store = useExperiments();
  const benchmark = useBenchmark((experiment) => {
    void store.save(experiment);
    logActivity({ kind: "benchmark", subject: experiment.config.family });
  });
  const isRunning = benchmark.status !== "idle";
  const problems = configProblems(config);
  const { experiment, progress } = benchmark;
  const shared = useSharedSession("benchmark", ({ session }) => {
    const [problem] = configProblems(session.config);
    if (problem) throw new SessionError(problem);
    setConfig(session.config);
    setPreset("custom");
  });

  return (
    <>
      <PageHeader title="Benchmark">
        <p>
          Measure real running times in your own browser and count the operations behind them. The
          work happens in a background thread, so the page stays usable.
        </p>
        <div className="mt-4">
          <SessionActions
            title={`Benchmark: ${getFamily(config.family)?.name ?? config.family}`}
            getSession={() => ({ v: SESSION_VERSION, kind: "benchmark", config })}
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
      <div className="grid items-start gap-4 pb-14 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Configuration">
            <fieldset disabled={isRunning} className="min-w-0">
              <legend className="sr-only">Benchmark configuration</legend>
              <Configuration
                config={config}
                preset={preset}
                onChange={(next, nextPreset) => {
                  setConfig(next);
                  setPreset(nextPreset);
                }}
              />
            </fieldset>
            <div className="mt-5 space-y-2 border-t pt-4">
              {problems.length > 0 ? (
                <ul role="alert" className="space-y-1 text-sm font-medium text-(--bad-stroke)">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">
                  Estimated time: {formatDuration(estimateSeconds(config))}
                </p>
              )}
              {isRunning ? (
                <Button
                  icon={Square}
                  className="h-10 w-full"
                  disabled={benchmark.status === "cancelling"}
                  onClick={benchmark.cancel}
                >
                  {benchmark.status === "cancelling" ? "Cancelling" : "Cancel benchmark"}
                </Button>
              ) : (
                <Button
                  icon={Play}
                  variant="primary"
                  className="h-10 w-full"
                  disabled={problems.length > 0}
                  onClick={() => benchmark.start(config)}
                >
                  Run benchmark
                </Button>
              )}
            </div>
          </Panel>
          <DataPreview config={config} isValid={problems.length === 0} />
        </div>

        <div className="min-w-0 space-y-4">
          {isRunning && (
            <Panel title="Running">
              <p role="status" className="text-sm">
                {progress
                  ? `Size ${progress.point + 1} of ${pointsOf(experiment?.config ?? config).length}, ${progress.phase}: ${coreName(experiment?.config ?? config, progress.core)}`
                  : "Starting the worker and checking the clock"}
              </p>
              <progress
                aria-label="Benchmark progress"
                className="mt-2 h-2 w-full accent-primary"
                max={1}
                value={
                  progress
                    ? (progress.point + progress.done / Math.max(1, progress.total)) /
                      pointsOf(experiment?.config ?? config).length
                    : 0
                }
              />
              <p className="mt-2 text-xs text-muted">
                For steadier times, keep this tab in front and avoid other heavy work.
              </p>
            </Panel>
          )}
          {benchmark.problem && (
            <p
              role="alert"
              className="rounded-xl border border-(--bad-stroke) bg-(--bad-fill) px-4 py-3 text-sm text-(--bad-text)"
            >
              {benchmark.problem}
            </p>
          )}
          {experiment && experiment.measurements.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">
                  {experiment.name}
                  {!isRunning && experiment.status === "cancelled" && (
                    <span className="ml-2 text-sm font-normal text-highlight">
                      Cancelled, not saved. It shows the sizes that were finished.
                    </span>
                  )}
                </h2>
                {!isRunning && (
                  <div className="flex gap-2">
                    <Button
                      icon={FileSpreadsheet}
                      onClick={() =>
                        download(
                          fileName(experiment.name, "csv"),
                          exportCsv(experiment),
                          "text/csv",
                        )
                      }
                    >
                      Export CSV
                    </Button>
                    <Button
                      icon={FileJson}
                      onClick={() =>
                        download(
                          fileName(experiment.name, "json"),
                          exportJson(experiment),
                          "application/json",
                        )
                      }
                    >
                      Export JSON
                    </Button>
                  </div>
                )}
              </div>
              <Results key={experiment.id} experiment={experiment} isRunning={isRunning} />
            </>
          ) : (
            !isRunning && <Introduction />
          )}
          <div id="history" className="scroll-mt-20">
            <History
              store={store}
              shown={experiment}
              isRunning={isRunning}
              onOpen={benchmark.show}
              onRerun={(e) => {
                setConfig(e.config);
                setPreset("custom");
                benchmark.start(e.config);
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

const coreName = (config: BenchmarkConfig, id: string) =>
  getFamily(config.family)?.cores.find((c) => c.id === id)?.name ?? id;

function DataPreview({ config, isValid }: { config: BenchmarkConfig; isValid: boolean }) {
  const family = getFamily(config.family);
  const size = Math.min(PREVIEW_SIZE, config.sweep === "density" ? config.max : config.min);
  const { distribution, density, seed } = config;
  const text = useMemo(
    () =>
      family && isValid
        ? family.preview(family.generate(size, { distribution, density, seed }))
        : null,
    [family, size, distribution, density, seed, isValid],
  );
  if (!text) return null;
  return (
    <Panel title="Data preview">
      <pre className="max-h-48 overflow-auto font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
        {text}
      </pre>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        Generated from seed {seed} with size {size}. The same seed gives the same data, and every
        algorithm gets a copy of it.
      </p>
    </Panel>
  );
}

function Introduction() {
  return (
    <Panel title="How the measurements work">
      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
        <li>
          The timed code is the algorithm alone, without any visualization. The input is copied
          before the clock starts, and the answers are compared after it stops.
        </li>
        <li>
          Warm-up runs come first, so that the browser has compiled the code. Then the algorithms
          take turns, and a different one goes first in every round.
        </li>
        <li>
          Short runs are repeated until the clock can resolve them. What is still too short is
          marked and not used for comparisons.
        </li>
        <li>Operations are counted in a separate run, because counting takes time as well.</li>
        <li>
          Times depend on your device, the browser and what else is running. They describe this
          implementation on this machine, not the algorithm in general.
        </li>
      </ul>
    </Panel>
  );
}
