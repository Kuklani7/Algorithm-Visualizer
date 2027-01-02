/** Between the workspace store and sessions that can be saved and shared. */
import { getEntry } from "@/algorithms/catalog";
import { SESSION_VERSION, type PlaygroundSession } from "@/session/schema";
import { parseValues } from "@/session/values";
import { useWorkspaceStore } from "./workspace-store";

/** What is open right now, or null while an algorithm is loading. */
export function currentSession(): PlaygroundSession | null {
  const { algorithmId, module, values, playback, speed } = useWorkspaceStore.getState();
  if (!algorithmId || !module) return null;
  return {
    v: SESSION_VERSION,
    kind: "playground",
    algorithm: algorithmId,
    values,
    step: playback.index,
    speed,
  };
}
export const defaultTitle = (session: PlaygroundSession) => getEntry(session.algorithm).name;

/** Opens a session. Throws a `SessionError` when its values do not fit the algorithm. */
export async function openSession(session: PlaygroundSession): Promise<void> {
  await useWorkspaceStore.getState().open(session.algorithm, (module) => ({
    values: parseValues(module.fields, session.values),
    step: session.step,
    speed: session.speed,
  }));
  if (useWorkspaceStore.getState().loadFailed)
    throw new Error(`${getEntry(session.algorithm).name} could not be loaded.`);
}
