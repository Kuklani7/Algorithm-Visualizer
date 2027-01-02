import { useEffect, useRef, useState } from "react";
import type { BenchmarkConfig } from "@/benchmark/config";
import { runBenchmark, type BenchmarkRun, type Progress } from "@/benchmark/controller";
import { createExperiment, type Experiment } from "@/benchmark/experiment";
import type { Measurement } from "@/benchmark/protocol";

export interface BenchmarkState {
  readonly status: "idle" | "running" | "cancelling";
  readonly progress: Progress | null;
  /** The experiment on screen. Grows while it is running. */
  readonly experiment: Experiment | null;
  readonly problem: string | null;
}

/** Runs experiments in a worker, one at a time. Leaving the page stops the worker. */
export function useBenchmark(onComplete: (experiment: Experiment) => void) {
  const [state, setState] = useState<BenchmarkState>({
    status: "idle",
    progress: null,
    experiment: null,
    problem: null,
  });
  const run = useRef<BenchmarkRun | null>(null);
  useEffect(() => () => run.current?.dispose(), []);

  const start = (config: BenchmarkConfig) => {
    run.current?.dispose();
    const id = crypto.randomUUID();
    const environment = {
      browser: navigator.userAgent.slice(0, 300),
      processors: navigator.hardwareConcurrency || 0,
      resolution: 0,
    };
    const measurements: Measurement[] = [];
    const startedAt = new Date();
    const build = (status: Experiment["status"]) =>
      createExperiment(
        { config, status, environment: { ...environment }, measurements: [...measurements] },
        startedAt,
        id,
      );
    setState({ status: "running", progress: null, experiment: build("cancelled"), problem: null });
    run.current = runBenchmark(id, config, {
      onReady: (resolution) => {
        environment.resolution = resolution;
      },
      onProgress: (progress) => setState((s) => ({ ...s, progress })),
      onMeasurements: (added) => {
        measurements.push(...added);
        setState((s) => ({ ...s, experiment: build("cancelled") }));
      },
      onFinish: (outcome, problem) => {
        const experiment = build(outcome === "complete" ? "complete" : "cancelled");
        const hasResults = measurements.length > 0;
        setState({
          status: "idle",
          progress: null,
          experiment: hasResults ? experiment : null,
          problem: outcome === "failed" ? (problem ?? "The benchmark failed.") : null,
        });
        if (outcome === "complete" && hasResults) onComplete(experiment);
      },
    });
  };

  return {
    ...state,
    start,
    cancel: () => {
      run.current?.cancel();
      setState((s) => (s.status === "running" ? { ...s, status: "cancelling" } : s));
    },
    show: (experiment: Experiment | null) => {
      run.current?.dispose();
      setState({ status: "idle", progress: null, experiment, problem: null });
    },
  };
}
