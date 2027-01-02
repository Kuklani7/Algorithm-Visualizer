import { useEffect, useRef, useState } from "react";
import { responseSchema, type SearchRequest } from "@/counterexamples/protocol";
import type { SearchOptions, SearchProgress, StopReason } from "@/counterexamples/search";

export interface SearchState {
  readonly status: "idle" | "searching" | "done";
  readonly progress: SearchProgress;
  readonly reason: StopReason | null;
  readonly problem: string | null;
}
const NOTHING: SearchProgress = { tested: 0, valid: 0, found: [] };
const IDLE: SearchState = { status: "idle", progress: NOTHING, reason: null, problem: null };
/** Extra time on top of the limit before a silent worker is given up. */
const GRACE_MS = 5000;

/** Searches in a worker. A new search, cancelling and leaving the page all terminate it. */
export function useCounterexampleSearch(onFound: (progress: SearchProgress) => void) {
  const [state, setState] = useState<SearchState>(IDLE);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const start = (problem: string, strategy: string, options: SearchOptions) => {
    stop.current?.();
    const runId = crypto.randomUUID();
    let worker: Worker;
    try {
      worker = new Worker(new URL("../counterexamples/worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      setState({
        ...IDLE,
        status: "done",
        problem: "This browser does not allow web workers here.",
      });
      return;
    }
    const finish = (patch: Partial<SearchState>) => {
      end();
      setState((s) => ({ ...s, status: "done", ...patch }));
    };
    const watchdog = setTimeout(
      () => finish({ reason: "time" }),
      options.seconds * 1000 + GRACE_MS,
    );
    const end = () => {
      clearTimeout(watchdog);
      worker.terminate();
      stop.current = null;
    };
    stop.current = end;
    worker.onerror = (event) => finish({ problem: event.message || "The search stopped working." });
    worker.onmessage = (event: MessageEvent<unknown>) => {
      const parsed = responseSchema.safeParse(event.data);
      if (!parsed.success) return finish({ problem: "The worker sent an unreadable answer." });
      const message = parsed.data;
      if (message.runId !== runId) return;
      if (message.type === "ERROR") return finish({ problem: message.message });
      const { tested, valid, found } = message;
      const progress = { tested, valid, found };
      if (message.type === "PROGRESS") return setState((s) => ({ ...s, progress }));
      finish({ progress, reason: message.reason });
      if (found.length > 0) onFound(progress);
    };
    setState({ ...IDLE, status: "searching" });
    worker.postMessage({
      type: "START",
      runId,
      problem,
      strategy,
      options,
    } satisfies SearchRequest);
  };
  return {
    ...state,
    start,
    cancel: () => {
      stop.current?.();
      setState((s) => ({ ...s, status: "done", reason: "cancelled" }));
    },
    reset: () => {
      stop.current?.();
      setState(IDLE);
    },
  };
}
