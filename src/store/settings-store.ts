import { create } from "zustand";
import { PLAYBACK_SPEEDS, type PlaybackSpeed } from "@/engine/playback";
import { z } from "zod";
import { applySettings, LEGACY_THEME_KEY, SETTINGS_KEY } from "@/utils/appearance";

export const LANGUAGES = {
  java: { name: "Java", extension: "java" },
  python: { name: "Python", extension: "py" },
  cpp: { name: "C++", extension: "cpp" },
  typescript: { name: "TypeScript", extension: "ts" },
} as const;
export type Language = keyof typeof LANGUAGES;

const settingsSchema = z.object({
  theme: z.enum(["dark", "light", "system"]).catch("dark"),
  palette: z.enum(["standard", "distinct"]).catch("standard"),
  textSize: z.enum(["normal", "large", "larger"]).catch("normal"),
  motion: z.enum(["system", "reduced"]).catch("system"),
  speed: z.custom<PlaybackSpeed>((x) => PLAYBACK_SPEEDS.some((s) => s === x)).catch(1),
  /** Which side panels are open when a workspace starts. */
  layout: z.enum(["full", "focused"]).catch("full"),
  language: z.enum(Object.keys(LANGUAGES) as [Language, ...Language[]]).catch("java"),
  /** Notes next to vertices, such as distances. */
  graphNotes: z.boolean().catch(true),
  pseudocode: z.boolean().catch(true),
  variables: z.boolean().catch(true),
  autosave: z.boolean().catch(true),
  shortcuts: z.boolean().catch(true),
});
export type Settings = z.infer<typeof settingsSchema>;
export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});

/** Every damaged or missing value falls back to its default on its own. */
export function readSettings(text: string | null, legacyTheme: string | null = null): Settings {
  let data: unknown = {};
  try {
    data = JSON.parse(text ?? "{}");
  } catch {
    // Unreadable settings are replaced by the defaults.
  }
  const given = typeof data === "object" && data !== null && !Array.isArray(data) ? data : {};
  return settingsSchema.parse({
    ...(legacyTheme === "light" && { theme: "light" }),
    ...given,
  });
}

interface SettingsStore {
  readonly settings: Settings;
  /** False until the stored settings have been read in the browser. */
  readonly isLoaded: boolean;
  readonly change: (patch: Partial<Settings>) => void;
  readonly reset: () => void;
  readonly load: () => void;
}

export const useSettingsStore = create<SettingsStore>()((set, get) => {
  const save = (settings: Settings) => {
    set({ settings });
    applySettings(settings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be blocked. The settings still apply to this visit.
    }
  };
  return {
    settings: DEFAULT_SETTINGS,
    isLoaded: false,
    change: (patch) => save({ ...get().settings, ...patch }),
    reset: () => save(DEFAULT_SETTINGS),
    load: () => {
      if (get().isLoaded) return;
      let settings = DEFAULT_SETTINGS;
      try {
        settings = readSettings(
          localStorage.getItem(SETTINGS_KEY),
          localStorage.getItem(LEGACY_THEME_KEY),
        );
      } catch {
        // Storage is blocked.
      }
      set({ settings, isLoaded: true });
      applySettings(settings);
    },
  };
});
export const useSettings = () => useSettingsStore((s) => s.settings);
