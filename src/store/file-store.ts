/** The saved workspace that is open, and the automatic saving of what is on screen. */
import { create } from "zustand";
import { clearRecovery, saveRecovery, workspaces, type SavedWorkspace } from "@/storage/workspaces";
import { currentSession } from "./playground-session";
import { useSettingsStore } from "./settings-store";
import { useWorkspaceStore } from "./workspace-store";

const DELAY_MS = 800;

interface FileState {
  readonly file: SavedWorkspace | null;
  readonly status: "saved" | "changed" | "saving" | "failed";
}
export const useFileStore = create<FileState>()(() => ({ file: null, status: "saved" }));

export const attachFile = (file: SavedWorkspace | null) =>
  useFileStore.setState({ file, status: "saved" });

/** Writes the current state into the open workspace. Returns whether that worked. */
export async function saveFile(): Promise<boolean> {
  const { file } = useFileStore.getState();
  const session = currentSession();
  if (!file || !session) return false;
  useFileStore.setState({ status: "saving" });
  const next = { ...file, session, updatedAt: new Date().toISOString() };
  const isSaved = await workspaces.put(next);
  // Another workspace may have been opened, or something changed while this one was written.
  useFileStore.setState((s) =>
    s.file?.id !== file.id
      ? s
      : { file: next, status: !isSaved ? "failed" : s.status === "saving" ? "saved" : s.status },
  );
  return isSaved;
}

/** Saves after changes have settled. Returns a function that stops it. */
export function startAutosave(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    const session = currentSession();
    if (!session || !useSettingsStore.getState().settings.autosave) return;
    // A full disk must not interrupt the work. The open workspace reports problems itself.
    saveRecovery(session).catch(() => undefined);
    if (useFileStore.getState().file) void saveFile();
  };
  const stop = useWorkspaceStore.subscribe((now, before) => {
    if (now.algorithmId === null) return;
    const isSame =
      now.values === before.values &&
      now.playback.index === before.playback.index &&
      now.speed === before.speed &&
      now.algorithmId === before.algorithmId;
    if (isSame) return;
    if (useFileStore.getState().file) useFileStore.setState({ status: "changed" });
    // An untouched example is not worth recovering.
    const isPristine = now.past.length === 0 && now.playback.index === 0;
    if (isPristine && !useFileStore.getState().file) return;
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY_MS);
  });
  const onHide = () => {
    if (timer !== undefined) flush();
  };
  window.addEventListener("pagehide", onHide);
  document.addEventListener("visibilitychange", onHide);
  return () => {
    onHide();
    stop();
    window.removeEventListener("pagehide", onHide);
    document.removeEventListener("visibilitychange", onHide);
  };
}
export const forgetRecovery = () => clearRecovery().catch(() => undefined);
