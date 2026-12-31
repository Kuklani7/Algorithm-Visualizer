import { useEffect } from "react";
import { usePlaygroundStore } from "@/store/playground-store";

/** Space plays or pauses, arrows step, Home and End jump, Escape cancels an edit. */
export function usePlaygroundShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as Element;
      if (target.closest("input, select, textarea, [data-vertex], [data-edge]")) return;

      const store = usePlaygroundStore.getState();
      const { index, isPlaying } = store.playback;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => store.seek(index - 1),
        ArrowRight: () => store.seek(index + 1),
        Home: () => store.seek(0),
        End: () => store.seek(store.history.length - 1),
      };
      // Space already activates a focused button or link.
      if (!target.closest("button, a")) {
        actions[" "] = isPlaying ? store.pause : store.play;
      }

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
  }, []);
}
