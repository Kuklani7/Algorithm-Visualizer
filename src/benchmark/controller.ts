/** Runs one experiment in a worker and keeps the page responsive whatever happens in it. */
import { coresOf, pointsOf, type BenchmarkConfig } from "./config";
import { getFamily } from "./families";
import {
  responseSchema,
  type Measurement,
  type WorkerRequest,
  type WorkerResponse,
} from "./protocol";

export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export type Progress = Extract<WorkerResponse, { type: "PROGRESS" }>;
export interface RunCallbacks {
  readonly onReady?: (resolution: number) => void;
  readonly onProgress: (progress: Progress) => void;
  readonly onMeasurements: (measurements: readonly Measurement[]) => void;
  readonly onFinish: (outcome: "complete" | "cancelled" | "failed", message?: string) => void;
}

/** Waiting time after CANCEL before the worker is stopped by force. */
const CANCEL_GRACE_MS = 300;
/** Time to load the worker and prepare data, on top of the limit for one batch. */
const OVERHEAD_MS = 10_000;

export interface BenchmarkRun {
  cancel(): void;
  /** Stops everything at once and reports nothing more, e.g. when the page is left. */
  dispose(): void;
}

export function runBenchmark(
  experimentId: string,
  config: BenchmarkConfig,
  callbacks: RunCallbacks,
  createWorker: () => WorkerLike = () =>
    new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
): BenchmarkRun {
  const excluded = new Set<string>();
  let worker: WorkerLike | null = null;
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  let last: Progress | null = null;
  let nextPoint = 0;
  let isOver = false;

  const stopWorker = () => {
    clearTimeout(watchdog);
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
    }
    worker = null;
  };
  const finish: RunCallbacks["onFinish"] = (outcome, message) => {
    if (isOver) return;
    isOver = true;
    stopWorker();
    callbacks.onFinish(outcome, message);
  };
  const watch = (ms: number, onLate: () => void) => {
    clearTimeout(watchdog);
    watchdog = setTimeout(onLate, ms);
  };

  /** An algorithm took too long: leave it out from here on and continue in a new worker. */
  const onTimeout = () => {
    const slow = last;
    if (!slow) return finish("failed", "The benchmark worker did not start.");
    const point = pointsOf(config)[slow.point];
    if (slow.phase === "preparing" || !point)
      return finish("failed", "Preparing the data took too long. Try smaller sizes.");
    excluded.add(slow.core);
    callbacks.onMeasurements([
      {
        core: slow.core,
        point: slow.point,
        size: point.size,
        dimensions: {
          ...getFamily(config.family)?.expect(point.size, { ...config, density: point.density }),
        },
        status: "timeout",
        samples: [],
        batch: 1,
        belowResolution: false,
        ops: {},
        message: `One batch took longer than ${config.timeout} s.`,
      },
    ]);
    if (excluded.size >= coresOf(config).length) return finish("complete");
    start();
  };

  const onMessage = (raw: unknown) => {
    const parsed = responseSchema.safeParse(raw);
    if (!parsed.success) return finish("failed", "The worker sent an unreadable answer.");
    const message = parsed.data;
    if (message.experimentId !== experimentId) return;
    switch (message.type) {
      case "READY":
        callbacks.onReady?.(message.resolution);
        worker?.postMessage({
          type: "START",
          experimentId,
          from: nextPoint,
          excluded: [...excluded],
        });
        return;
      case "PROGRESS":
        last = message;
        watch(config.timeout * 1000 + (message.phase === "preparing" ? OVERHEAD_MS : 0), onTimeout);
        callbacks.onProgress(message);
        return;
      case "RESULT":
        nextPoint = message.point + 1;
        // Algorithms that timed out at this size were already reported.
        callbacks.onMeasurements(
          message.measurements.filter(
            (m) =>
              !(m.status === "skipped" && last?.point === m.point && timedOutAt(m.core, m.point)),
          ),
        );
        return;
      case "COMPLETE":
        return finish(message.cancelled ? "cancelled" : "complete");
      case "ERROR":
        return finish("failed", message.message);
    }
  };
  const timeouts = new Map<string, number>();
  const timedOutAt = (core: string, point: number) => timeouts.get(core) === point;

  const start = () => {
    for (const core of excluded) if (!timeouts.has(core)) timeouts.set(core, last?.point ?? 0);
    stopWorker();
    last = null;
    try {
      worker = createWorker();
    } catch {
      return finish("failed", "This browser does not allow web workers here.");
    }
    worker.onmessage = (event) => onMessage(event.data);
    worker.onerror = (event) => finish("failed", event.message || "The worker stopped working.");
    watch(OVERHEAD_MS, onTimeout);
    worker.postMessage({ type: "INITIALIZE", experimentId, config });
  };
  start();

  return {
    cancel: () => {
      if (isOver) return;
      worker?.postMessage({ type: "CANCEL", experimentId });
      watch(CANCEL_GRACE_MS, () => finish("cancelled"));
    },
    dispose: () => {
      isOver = true;
      stopWorker();
    },
  };
}
