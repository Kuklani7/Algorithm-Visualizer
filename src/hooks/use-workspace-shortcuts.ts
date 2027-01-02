import { useEffect, type RefObject } from "react";
import { useSettingsStore } from "@/store/settings-store";
import { useWorkspaceStore } from "@/store/workspace-store";

/** Space plays or pauses, arrows step, Home and End jump, R restarts, Escape cancels an edit. */
export function useWorkspaceShortcuts(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as Element;
      if (event.defaultPrevented || event.altKey) return;
      if (!useSettingsStore.getState().settings.shortcuts) return;
      if (target.closest("input:not([type=range]), select, textarea")) return;

      const store = useWorkspaceStore.getState();
      if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (key === "z" || key === "y") {
          event.preventDefault();
          if (key === "y" || event.shiftKey) store.redo();
          else store.undo();
        }
        return;
      }
      if (target.closest("[data-vertex], [data-edge]") && event.key !== "Escape") return;
      // Once the workspace is scrolled out of view, the keys belong to the page again.
      const bottom = rootRef.current?.getBoundingClientRect().bottom ?? 0;
      if (bottom < 160) return;

      const { index, isPlaying } = store.playback;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => store.seek(index - 1),
        ArrowRight: () => store.seek(index + 1),
        Home: () => store.seek(0),
        End: () => store.seek(store.history.length - 1),
        r: store.restart,
        R: store.restart,
      };
      // Space already activates a focused button or link.
      if (!target.closest("button, a, summary"))
        actions[" "] = isPlaying ? store.pause : store.play;

      const action = actions[event.key];
      if (action) {
        event.preventDefault();
        action();
      } else if (event.key === "Escape") {
        store.cancelEdge();
        store.select(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rootRef]);
}
