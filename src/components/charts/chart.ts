/** Parts shared by all charts: series identity, scales, number formats and image export. */
import { scaleLinear, scaleLog } from "d3-scale";

export interface SeriesStyle {
  readonly id: string;
  readonly label: string;
  /** Position in the palette, 0 to 7. Belongs to the algorithm, not to its rank. */
  readonly slot: number;
}
export const colorOf = (slot: number) => `var(--s${slot % 8})`;

/** Gives every id its own slot. An id keeps its usual slot unless that one is taken. */
export function assignSlots(ids: readonly string[], all: readonly string[]): Map<string, number> {
  const slots = new Map<string, number>();
  const taken = new Set<number>();
  for (const id of [...ids].sort((a, b) => all.indexOf(a) - all.indexOf(b))) {
    let slot = Math.max(0, all.indexOf(id)) % 8;
    while (taken.has(slot) && taken.size < 8) slot = (slot + 1) % 8;
    taken.add(slot);
    slots.set(id, slot);
  }
  return slots;
}

/** Marker outlines around the origin, so that series differ in shape as well as color. */
export const MARKERS = [
  "M-4,0a4,4 0 1,0 8,0a4,4 0 1,0 -8,0",
  "M-4,-4h8v8h-8z",
  "M0,-5L5,4H-5z",
  "M0,-5.5L5.5,0L0,5.5L-5.5,0z",
] as const;
export const markerOf = (slot: number): string => MARKERS[slot % MARKERS.length] ?? MARKERS[0];

export type ScaleKind = "linear" | "log";
export function createScale(
  kind: ScaleKind,
  [low, high]: readonly [number, number],
  range: [number, number],
  pad = false,
) {
  if (kind === "log") {
    const scale = scaleLog()
      .domain([low, Math.max(high, low * 1.01)])
      .range(range);
    return pad ? scale.nice() : scale;
  }
  const scale = scaleLinear()
    .domain([low, high > low ? high : low + 1])
    .range(range);
  return pad ? scale.nice() : scale;
}

/** Fewer ticks than a logarithmic scale would give, so that labels never touch. */
export function ticksOf(scale: ReturnType<typeof createScale>, kind: ScaleKind, count: number) {
  const ticks = scale.ticks(count);
  if (kind === "linear" || ticks.length <= count) return ticks;
  const powers = ticks.filter((t) => Math.abs(Math.log10(t) - Math.round(Math.log10(t))) < 1e-9);
  const base = powers.length >= 2 ? powers : ticks;
  const every = Math.ceil(base.length / count);
  return base.filter((_, i) => i % every === 0);
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumSignificantDigits: 3 });
const precise = new Intl.NumberFormat("en", { maximumSignificantDigits: 4 });
export const formatCount = (n: number) =>
  Math.abs(n) >= 10_000 ? compact.format(n) : precise.format(n);

/** Milliseconds in the unit that reads best. */
export function formatTime(ms: number): string {
  if (ms === 0) return "0";
  if (ms < 1e-3) return `${precise.format(ms * 1e6)} ns`;
  if (ms < 1) return `${precise.format(ms * 1e3)} µs`;
  return ms < 1000 ? `${precise.format(ms)} ms` : `${precise.format(ms / 1000)} s`;
}

const STYLES = [
  "fill",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "opacity",
  "font-size",
  "font-weight",
  "text-anchor",
];

/** Turns a drawn chart into a PNG with the colors of the current theme. */
export async function chartToPng(
  svg: SVGSVGElement,
  title: string,
  legend: readonly SeriesStyle[],
) {
  const { width, height } = svg.viewBox.baseVal;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...svg.querySelectorAll<SVGElement>("*")];
  const to = [copy, ...copy.querySelectorAll<SVGElement>("*")];
  // The image has no access to the page's style sheets, so computed values are written out.
  from.forEach((element, i) => {
    const computed = getComputedStyle(element);
    for (const name of STYLES) to[i]?.style.setProperty(name, computed.getPropertyValue(name));
  });
  const page = getComputedStyle(document.documentElement);
  const color = (name: string) => page.getPropertyValue(name).trim();
  copy.querySelectorAll("[data-hover]").forEach((e) => e.remove());
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  copy.style.fontFamily = "system-ui, sans-serif";

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const scale = 2;
  const header = 34;
  const footer = legend.length > 0 ? 28 * Math.ceil(legend.length / 3) + 8 : 0;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = (height + header + footer) * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot create images.");
  context.scale(scale, scale);
  context.fillStyle = color("--surface");
  context.fillRect(0, 0, width, height + header + footer);
  context.fillStyle = color("--fg");
  context.font = "600 15px system-ui, sans-serif";
  context.fillText(title, 12, 23);
  context.drawImage(image, 0, header, width, height);
  context.font = "13px system-ui, sans-serif";
  legend.forEach(({ label, slot }, i) => {
    const x = 16 + (i % 3) * (width / 3);
    const y = header + height + 20 + Math.floor(i / 3) * 28;
    context.fillStyle = color(`--s${slot % 8}`);
    context.fillRect(x, y - 9, 10, 10);
    context.fillStyle = color("--fg");
    context.fillText(label, x + 16, y);
  });
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The image could not be created."))),
      "image/png",
    ),
  );
}
