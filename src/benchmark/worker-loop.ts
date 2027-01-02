/** The worker's behavior without the worker, so that tests can drive it directly. */
import { configProblems, pointsOf, type BenchmarkConfig } from "./config";
import { measurePoint, measureResolution } from "./engine";
import { requestSchema, type WorkerResponse } from "./protocol";

interface Options {
  readonly post: (message: WorkerResponse) => void;
  readonly now: () => number;
  readonly pause: () => Promise<void>;
}

export function createWorkerLoop({ post, now, pause }: Options) {
  let current: { id: string; config: BenchmarkConfig; cancelled: boolean } | null = null;
  let resolution = 0;

  return async (raw: unknown): Promise<void> => {
    const parsed = requestSchema.safeParse(raw);
    if (!parsed.success) {
      post({ type: "ERROR", experimentId: current?.id ?? "", message: "Unknown message." });
      return;
    }
    const message = parsed.data;
    const { experimentId } = message;
    if (message.type === "INITIALIZE") {
      if (current) current.cancelled = true;
      const problems = configProblems(message.config);
      if (problems.length > 0) {
        post({ type: "ERROR", experimentId, message: problems.join(" ") });
        return;
      }
      current = { id: experimentId, config: message.config, cancelled: false };
      resolution = measureResolution(now);
      post({ type: "READY", experimentId, resolution });
      return;
    }
    const run = current;
    // A message about another experiment arrived late and no longer matters.
    if (!run || run.id !== experimentId) return;
    if (message.type === "CANCEL") {
      run.cancelled = true;
      return;
    }
    try {
      const excluded = new Set(message.excluded);
      for (let point = message.from; point < pointsOf(run.config).length; point++) {
        const measurements = await measurePoint(run.config, point, excluded, {
          now,
          resolution,
          pause,
          isCancelled: () => run.cancelled,
          progress: (p) => post({ type: "PROGRESS", experimentId, ...p }),
        });
        if (!measurements) break;
        post({ type: "RESULT", experimentId, point, measurements });
      }
      post({ type: "COMPLETE", experimentId, cancelled: run.cancelled });
    } catch (error) {
      post({
        type: "ERROR",
        experimentId,
        message: error instanceof Error ? error.message : "The benchmark failed.",
      });
    }
  };
}
