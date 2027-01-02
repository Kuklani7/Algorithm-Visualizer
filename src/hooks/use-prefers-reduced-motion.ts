import { useSyncExternalStore } from "react";
import { useSettingsStore } from "@/store/settings-store";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  const stop = useSettingsStore.subscribe(onChange);
  media.addEventListener("change", onChange);
  return () => {
    stop();
    media.removeEventListener("change", onChange);
  };
}

const isReduced = () =>
  window.matchMedia(QUERY).matches || document.documentElement.dataset.motion === "reduced";

/**
 * The system setting or the one on the settings page. Hydration-safe: always false on the server and during hydration. Motion's own
 * `useReducedMotion` reads the preference immediately, which mismatches server markup.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, isReduced, () => false);
}
