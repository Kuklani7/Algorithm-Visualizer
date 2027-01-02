/**
 * The colors of `globals.css` for pictures that are drawn without a page. A test compares
 * them with the style sheet.
 */
import type { Tone } from "@/types/view";

export type Theme = "light" | "dark";
export interface ToneColors {
  readonly fill: string;
  readonly stroke: string;
  readonly text: string;
}
interface Base {
  readonly bg: string;
  readonly surface: string;
  readonly line: string;
  readonly fg: string;
  readonly muted: string;
  readonly primary: string;
  readonly secondary: string;
  readonly highlight: string;
  readonly edge: string;
  readonly groupBase: string;
  readonly groupMix: number;
  readonly groups: readonly string[];
  readonly tones: Readonly<
    Record<
      "idle" | "frontier" | "current" | "compare" | "done" | "path" | "bad",
      readonly [fill: string, stroke: string, text: string]
    >
  >;
}

export const PALETTES: Readonly<Record<Theme, Base>> = {
  light: {
    bg: "#f5f7fa",
    surface: "#ffffff",
    line: "#d5dde8",
    fg: "#0f172a",
    muted: "#4f5d73",
    primary: "#047857",
    secondary: "#2563eb",
    highlight: "#a34a06",
    edge: "#94a3b8",
    groupBase: "#ffffff",
    groupMix: 0.82,
    groups: [
      "#2563eb",
      "#c2410c",
      "#15803d",
      "#9333ea",
      "#be185d",
      "#0e7490",
      "#a16207",
      "#475569",
    ],
    tones: {
      idle: ["#e2e8f0", "#64748b", "#0f172a"],
      frontier: ["#dbeafe", "#2563eb", "#1e3a8a"],
      current: ["#fbbf24", "#b45309", "#1c1303"],
      compare: ["#ede9fe", "#7c3aed", "#4c1d95"],
      done: ["#a7f3d0", "#047857", "#053b2b"],
      path: ["#047857", "#022c22", "#ffffff"],
      bad: ["#fee2e2", "#dc2626", "#7f1d1d"],
    },
  },
  dark: {
    bg: "#090e1a",
    surface: "#111827",
    line: "#263248",
    fg: "#f8fafc",
    muted: "#9aa8bd",
    primary: "#10b981",
    secondary: "#60a5fa",
    highlight: "#f59e0b",
    edge: "#55647c",
    groupBase: "#0b1220",
    groupMix: 0.68,
    groups: [
      "#60a5fa",
      "#fb923c",
      "#4ade80",
      "#c084fc",
      "#f472b6",
      "#22d3ee",
      "#facc15",
      "#cbd5e1",
    ],
    tones: {
      idle: ["#1e293b", "#7486a0", "#f1f5f9"],
      frontier: ["#1e3a8a", "#60a5fa", "#eff6ff"],
      current: ["#f59e0b", "#fcd34d", "#1c1303"],
      compare: ["#4c1d95", "#a78bfa", "#f5f3ff"],
      done: ["#065f46", "#34d399", "#ecfdf5"],
      path: ["#34d399", "#ecfdf5", "#022c22"],
      bad: ["#7f1d1d", "#f87171", "#fef2f2"],
    },
  },
};

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function mix(a: string, b: string, share: number): string {
  const other = channels(b);
  return `#${channels(a)
    .map((x, i) => Math.round(x * share + (other[i] ?? 0) * (1 - share)))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function toneColors(tone: Tone, theme: Theme): ToneColors {
  const p = PALETTES[theme];
  if (tone === "off") return { fill: "none", stroke: p.tones.idle[1], text: p.muted };
  if (tone === "red") return { fill: "#c62f3a", stroke: "#ff8b8f", text: "#ffffff" };
  if (tone === "black") return { fill: "#14181f", stroke: "#7d8899", text: "#ffffff" };
  if (/^g\d$/.test(tone)) {
    const stroke = p.groups[Number(tone[1])] ?? p.fg;
    return { fill: mix(p.groupBase, stroke, p.groupMix), stroke, text: p.fg };
  }
  const [fill, stroke, text] = p.tones[tone as keyof Base["tones"]];
  return { fill, stroke, text };
}
