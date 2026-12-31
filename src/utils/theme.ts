const STORAGE_KEY = "algoscope-theme";

/** Runs before first paint so the stored theme never flashes. Dark is the default. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="light")document.documentElement.classList.remove("dark")}catch{}`;

export function toggleTheme(): void {
  const isDark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
  } catch {
    // Storage can be blocked; the theme still applies to this visit.
  }
}
