/** Settings that change how every page looks. They are classes and attributes on <html>. */
export const SETTINGS_KEY = "algoscope-settings";
export const LEGACY_THEME_KEY = "algoscope-theme";

interface Appearance {
  readonly theme: "dark" | "light" | "system";
  readonly palette: string;
  readonly textSize: string;
  readonly motion: string;
  readonly graphNotes: boolean;
}

/**
 * Self-contained, because its source also runs as an inline script before first paint. That
 * way nothing flashes. Dark is the default.
 */
function apply(s: Partial<Appearance>) {
  const root = document.documentElement;
  const isLight =
    s.theme === "light" ||
    (s.theme === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  // An embed follows the website around it, not the settings of this browser.
  const fixed = root.dataset.fixedTheme;
  root.classList.toggle("dark", fixed ? fixed === "dark" : !isLight);
  root.dataset.palette = s.palette ?? "standard";
  root.dataset.text = s.textSize ?? "normal";
  root.dataset.motion = s.motion ?? "system";
  root.dataset.notes = s.graphNotes === false ? "off" : "on";
}
export const applySettings: (s: Appearance) => void = apply;

/** Plain JavaScript with the same effect as `apply`. A test compares the two. */
export const APPEARANCE_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"{}")||{},d=document.documentElement,t=s.theme||(localStorage.getItem("${LEGACY_THEME_KEY}")==="light"?"light":"dark");d.classList.toggle("dark",!(t==="light"||(t==="system"&&matchMedia("(prefers-color-scheme: light)").matches)));d.dataset.palette=s.palette||"standard";d.dataset.text=s.textSize||"normal";d.dataset.motion=s.motion||"system";d.dataset.notes=s.graphNotes===false?"off":"on"}catch(e){}`;
