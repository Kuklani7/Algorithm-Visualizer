import { create } from "zustand";
import * as database from "@/storage/database";
import { eventSchema, type NewEvent, type ProgressEvent } from "./progress";

interface ActivityState {
  readonly status: "loading" | "ready";
  readonly events: readonly ProgressEvent[];
  readonly isPersistent: boolean;
  readonly problem: string | null;
}

/**
 * Learning progress in this browser. Every event is stored on its own, so several open tabs
 * can add to it without overwriting each other.
 */
export const useActivity = create<ActivityState>()(() => ({
  status: "loading",
  events: [],
  isPersistent: true,
  problem: null,
}));

const report = (error: unknown) =>
  useActivity.setState({
    problem: error instanceof Error ? error.message : "Your progress could not be saved.",
  });

export async function loadActivity(): Promise<void> {
  try {
    const stored = await database.readAll("progress");
    const events = stored.flatMap((value) => {
      const parsed = eventSchema.safeParse(value);
      return parsed.success ? [parsed.data] : [];
    });
    useActivity.setState({
      status: "ready",
      events,
      isPersistent: await database.isPersistent(),
      problem: null,
    });
  } catch (error) {
    useActivity.setState({ status: "ready" });
    report(error);
  }
}

/** With a fixed `id`, the same thing is only kept once. */
export function logActivity(event: NewEvent, id: string = crypto.randomUUID()): void {
  if (useActivity.getState().events.some((e) => e.id === id)) return;
  const complete: ProgressEvent = {
    ...event,
    id,
    at: new Date().toISOString(),
  };
  useActivity.setState((s) => ({ events: [...s.events, complete] }));
  database.write("progress", complete).catch(report);
}

/** Adds imported events to what is there. Events that already exist are not duplicated. */
export async function mergeActivity(events: readonly ProgressEvent[]): Promise<void> {
  try {
    for (const event of events) await database.write("progress", event);
  } catch (error) {
    report(error);
    return;
  }
  await loadActivity();
}

export async function resetActivity(): Promise<void> {
  try {
    await database.clear("progress");
    useActivity.setState({ events: [], problem: null });
  } catch (error) {
    report(error);
  }
}
