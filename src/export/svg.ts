/**
 * Draws a step as a standalone SVG, for files and link previews. It needs no page and no
 * style sheet, and every text in it is escaped.
 */
import type { GraphInput } from "@/types/graph";
import type {
  ArrayView,
  BucketsView,
  GraphView,
  GridView,
  LinkedView,
  SequenceView,
  TableView,
  TextView,
  TimelineView,
  Tone,
  TreeView,
  View,
} from "@/types/view";
import { labelsOf } from "@/utils/graph";
import { edgeGeometry, fitBox, placeLabels, VERTEX_RADIUS as R } from "@/utils/graph-geometry";
import { layoutTree, NODE_HEIGHT } from "@/utils/tree-layout";
import { PALETTES, toneColors, type Theme } from "./palette";

const SANS = "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif";
const MONO = "'IBM Plex Mono', Consolas, Menlo, monospace";

interface Block {
  readonly width: number;
  readonly height: number;
  readonly body: string;
}
export interface GraphContext {
  readonly input: GraphInput;
  readonly showWeights: boolean;
  readonly showSource: boolean;
  readonly showTarget: boolean;
}

export const escapeXml = (text: string): string =>
  text
    // Control characters are not allowed in XML.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const n = (x: number) => Number(x.toFixed(1));
const minus = (x: string | number) => String(x).replace(/^-/, "−");

interface TextOptions {
  readonly size?: number;
  readonly color: string;
  readonly anchor?: "start" | "middle" | "end";
  readonly weight?: number;
  readonly mono?: boolean;
  readonly halo?: string;
}
function text(x: number, y: number, value: string, o: TextOptions): string {
  const halo = o.halo
    ? ` paint-order="stroke" stroke="${o.halo}" stroke-width="5" stroke-linejoin="round"`
    : "";
  return `<text x="${n(x)}" y="${n(y)}" fill="${o.color}" font-size="${o.size ?? 13}" font-family="${o.mono ? MONO : SANS}" font-weight="${o.weight ?? 400}" text-anchor="${o.anchor ?? "middle"}" dominant-baseline="central"${halo}>${escapeXml(value)}</text>`;
}
const monoWidth = (value: string, size = 13) => [...value].length * size * 0.61;

class Draw {
  constructor(readonly theme: Theme) {}
  get p() {
    return PALETTES[this.theme];
  }
  /** A cell or chip as on the page. Shapes repeat what the color says. */
  box(x: number, y: number, w: number, h: number, tone: Tone, label: string, size = 13): string {
    const idle = tone === "idle";
    const c = toneColors(tone, this.theme);
    const isStrong = tone === "current" || tone === "path" || tone === "compare";
    const dash = tone === "off" || tone === "bad" ? ' stroke-dasharray="5 3"' : "";
    return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="5" fill="${idle ? this.p.surface : c.fill}" stroke="${idle ? this.p.line : c.stroke}" stroke-width="${isStrong ? 3 : 1.5}"${dash}/>${text(x + w / 2, y + h / 2, label, { color: idle ? this.p.fg : c.text, size, mono: true, weight: 500 })}`;
  }
  empty(x: number, y: number, w: number, h: number): string {
    return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="5" fill="none" stroke="${this.p.line}" stroke-width="1.5" stroke-dasharray="2 3"/>`;
  }

  graph(view: GraphView, context: GraphContext | null): Block {
    if (!context) return { width: 0, height: 0, body: "" };
    const { graph, source, target } = context.input;
    const [x0 = 0, y0 = 0, width = 400, height = 260] = fitBox(graph.vertices)
      .split(" ")
      .map(Number);
    const byId = new Map(graph.vertices.map((v) => [v.id, v]));
    const labels = labelsOf(graph);
    const ids = new Set(graph.edges.map((e) => e.id));
    const edges = graph.edges.flatMap((edge) => {
      const ends = view.reversed ? [edge.target, edge.source] : [edge.source, edge.target];
      const [from, to] = ends.map((id) => byId.get(id));
      if (!from || !to) return [];
      const geometry = edgeGeometry(from, to, {
        directed: graph.directed,
        curved: graph.directed && ids.has(`${edge.target}->${edge.source}`),
      });
      return [{ edge, geometry, tone: view.edges[edge.id] ?? ("idle" as Tone) }];
    });
    const stroke = (tone: Tone) =>
      tone === "idle" ? this.p.edge : toneColors(tone, this.theme).stroke;
    const lines = edges.map(({ geometry, tone }) => {
      const isThin = tone === "idle" || tone === "off";
      const dash =
        tone === "compare" || tone === "current"
          ? "9 6"
          : tone === "off"
            ? "3 6"
            : tone === "bad"
              ? "14 4"
              : "";
      return `<path d="${geometry.path}" fill="none" stroke="${stroke(tone)}" stroke-width="${isThin ? 2 : 4}" stroke-linecap="round"${dash && ` stroke-dasharray="${dash}"`}${tone === "off" ? ' opacity="0.55"' : ""}/>${geometry.arrow ? `<polygon points="${geometry.arrow}" fill="${stroke(tone)}"/>` : ""}`;
    });
    const points = context.showWeights
      ? placeLabels(
          edges.map((e) => e.geometry),
          graph.vertices,
        )
      : [];
    const weights = points.map((at, i) => {
      const e = edges[i];
      if (!e) return "";
      const label = minus(view.edgeLabels?.[e.edge.id] ?? e.edge.weight);
      const w = label.length * 8 + 10;
      return `<rect x="${n(at.x - w / 2)}" y="${n(at.y - 10)}" width="${w}" height="20" rx="6" fill="${this.p.bg}" stroke="${stroke(e.tone)}" stroke-width="1.25"/>${text(at.x, at.y, label, { color: this.p.fg, mono: true, weight: 500 })}`;
    });
    const vertices = graph.vertices.map((v) => {
      const state = view.vertices[v.id];
      const tone = state?.tone ?? "idle";
      const c = toneColors(tone, this.theme);
      const ring =
        tone === "current"
          ? `<circle cx="${n(v.x)}" cy="${n(v.y)}" r="${R + 6}" fill="none" stroke="${c.stroke}" stroke-width="3"/>`
          : tone === "path"
            ? `<circle cx="${n(v.x)}" cy="${n(v.y)}" r="${R + 5}" fill="none" stroke="${c.fill}" stroke-width="3"/>`
            : "";
      const inner =
        tone === "frontier"
          ? `<circle cx="${n(v.x)}" cy="${n(v.y)}" r="${R - 5}" fill="none" stroke="${c.stroke}" stroke-width="1.25" opacity="0.75"/>`
          : "";
      const badge =
        tone === "done" || tone === "bad"
          ? `<g transform="translate(${n(v.x + R * 0.75)} ${n(v.y - R * 0.75)})"><circle r="7.5" fill="${c.stroke}"/><path d="${tone === "done" ? "M-3.2 0.2 -0.9 2.6 3.4 -2.2" : "M-2.6 -2.6 2.6 2.6M2.6 -2.6-2.6 2.6"}" fill="none" stroke="${this.p.bg}" stroke-width="2" stroke-linecap="round"/></g>`
          : "";
      const roles = [
        context.showSource && v.id === source && "Start",
        context.showTarget && v.id === target && "Target",
      ].filter(Boolean);
      const halo = this.p.bg;
      return [
        ring,
        `<circle cx="${n(v.x)}" cy="${n(v.y)}" r="${R}" fill="${tone === "off" ? this.p.bg : c.fill}" stroke="${c.stroke}" stroke-width="2.5"${tone === "off" ? ' stroke-dasharray="5 5"' : ""}/>`,
        inner,
        text(v.x, v.y, labels.get(v.id) ?? v.id, { color: c.text, size: 16, weight: 600 }),
        badge,
        roles.length > 0
          ? text(v.x, v.y - R - 16, roles.join(" + "), {
              color: this.p.fg,
              size: 11,
              weight: 600,
              halo,
            })
          : "",
        state?.note
          ? text(v.x, v.y + R + 13, state.note, {
              color: this.p.muted,
              size: 12,
              mono: true,
              weight: 500,
              halo,
            })
          : "",
      ].join("");
    });
    return {
      width,
      height,
      body: `<g transform="translate(${-x0} ${-y0})">${[...lines, ...weights, ...vertices].join("")}</g>`,
    };
  }

  array({ cells, pointers = [], ranges = [], firstIndex = 0, bars }: ArrayView): Block {
    const columns = Math.max(1, cells.length, ...pointers.map((p) => p.index - firstIndex + 1));
    const w = Math.max(
      38,
      ...cells.map((c) => (c ? monoWidth(String(c.value), 14) + 14 : 0)),
      ...pointers.map((p) => p.name.length * 6.5),
    );
    const step = w + 4;
    const numbers = cells.map((c) => (typeof c?.value === "number" ? c.value : 0));
    const top = Math.max(0, ...numbers);
    const low = Math.min(0, ...numbers);
    const barArea = bars ? 130 : 0;
    const scale = (barArea - 10) / Math.max(1, top - low);
    const parts: string[] = [];
    cells.forEach((cell, i) => {
      const x = i * step;
      if (bars && cell) {
        const value = numbers[i] ?? 0;
        const h = Math.max(4, Math.abs(value) * scale);
        const c = toneColors(cell.tone, this.theme);
        const base = barArea - 10 + low * scale;
        parts.push(
          `<rect x="${n(x)}" y="${n(value < 0 ? base : base - h)}" width="${n(w)}" height="${n(h)}" rx="3" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5"/>`,
        );
      }
      parts.push(
        cell
          ? this.box(x, barArea, w, 38, cell.tone, minus(cell.value), 14)
          : this.empty(x, barArea, w, 38),
        text(x + w / 2, barArea + 50, String(i + firstIndex), {
          color: this.p.muted,
          size: 11,
          mono: true,
        }),
      );
    });
    let bottom = barArea + 60;
    const above = new Map<number, number>();
    for (const { name, index } of pointers) {
      const row = above.get(index) ?? 0;
      above.set(index, row + 1);
      const x = (index - firstIndex) * step + w / 2;
      const y = barArea + 68 + row * 15;
      parts.push(
        text(x, y, `${row === 0 ? "▲ " : ""}${name}`, {
          color: this.p.highlight,
          size: 12,
          weight: 600,
        }),
      );
      bottom = Math.max(bottom, y + 10);
    }
    const rows: { from: number; to: number }[][] = [];
    const rangeTop = bottom;
    for (const range of ranges) {
      let row = rows.findIndex((r) => r.every((o) => o.to < range.from || o.from > range.to));
      if (row === -1) row = rows.push([]) - 1;
      rows[row]?.push(range);
      const x = (range.from - firstIndex) * step;
      const width = (range.to - range.from + 1) * step - 4;
      const y = rangeTop + 4 + row * 26;
      parts.push(
        `<path d="M${n(x)} ${n(y)}v14h${n(width)}v-14" fill="none" stroke="${this.p.muted}"/>`,
        text(x + width / 2, y + 7, range.label, { color: this.p.muted, size: 11 }),
      );
      bottom = Math.max(bottom, y + 20);
    }
    return { width: columns * step - 4, height: bottom, body: parts.join("") };
  }

  table({ corner = "", columns, rows, blocks }: TableView): Block {
    const head = Math.max(
      34,
      monoWidth(corner, 12) + 16,
      ...rows.map((r) => monoWidth(r.label, 12) + 16),
    );
    const widths = columns.map((c, i) =>
      Math.max(
        34,
        monoWidth(c, 12) + 12,
        ...rows.map((r) => monoWidth(r.cells[i]?.value ?? "", 12) + 12),
      ),
    );
    const lefts = widths.map((_, i) => head + widths.slice(0, i).reduce((a, b) => a + b + 3, 0));
    const width = (lefts.at(-1) ?? head) + (widths.at(-1) ?? 0);
    const parts = [
      text(8, 13, corner, { color: this.p.muted, size: 12, mono: true, anchor: "start" }),
      ...columns.map((c, i) =>
        text((lefts[i] ?? 0) + (widths[i] ?? 0) / 2, 13, c, {
          color: this.p.fg,
          size: 12,
          mono: true,
          weight: 500,
        }),
      ),
    ];
    rows.forEach((row, r) => {
      const y = 28 + r * 33;
      parts.push(
        text(8, y + 15, row.label, {
          color: this.p.fg,
          size: 12,
          mono: true,
          weight: 500,
          anchor: "start",
        }),
      );
      row.cells.forEach((cell, c) => {
        const [x, w] = [lefts[c] ?? 0, widths[c] ?? 34];
        parts.push(
          cell.value === null
            ? this.empty(x, y, w, 30)
            : this.box(x, y, w, 30, cell.tone ?? "idle", minus(cell.value), 12),
        );
        if (blocks && (c + 1) % blocks === 0 && c + 1 < row.cells.length)
          parts.push(
            `<path d="M${n(x + w + 1.5)} ${y - 1}v32" stroke="${this.p.muted}" stroke-width="2"/>`,
          );
      });
      if (blocks && (r + 1) % blocks === 0 && r + 1 < rows.length)
        parts.push(
          `<path d="M${n(head)} ${y + 31.5}H${n(width)}" stroke="${this.p.muted}" stroke-width="2"/>`,
        );
    });
    return { width, height: 28 + rows.length * 33, body: parts.join("") };
  }

  /** Chips in lines of limited width. */
  chips(items: readonly { label: string; tone?: Tone | undefined }[], limit = 620): Block {
    if (items.length === 0)
      return {
        width: 60,
        height: 26,
        body: text(0, 13, "Empty", { color: this.p.muted, anchor: "start" }),
      };
    let [x, y, width] = [0, 0, 0];
    const parts = items.map(({ label, tone }) => {
      const w = monoWidth(label) + 16;
      if (x > 0 && x + w > limit) [x, y] = [0, y + 32];
      const chip = this.box(x, y, w, 26, tone ?? "idle", label);
      x += w + 6;
      width = Math.max(width, x - 6);
      return chip;
    });
    return { width, height: y + 26, body: parts.join("") };
  }
  sequence = ({ items }: SequenceView) => this.chips(items);
  textBlock = ({ segments }: TextView) =>
    this.chips(segments.map((s) => ({ label: s.text, tone: s.tone })));

  tree({ nodes, roots, pointsUp }: TreeView): Block {
    if (nodes.length === 0) return this.chips([]);
    const { placed, width, height } = layoutTree(nodes, roots);
    const all = [...placed.values()];
    const links = all.map(({ node, x, y, parent }) => {
      const up = parent === null ? undefined : placed.get(parent);
      if (!up) return "";
      const [top, bottom] = [up.y + NODE_HEIGHT / 2, y - NODE_HEIGHT / 2];
      return `<path d="M${n(up.x)} ${n(top)}L${n(x)} ${n(bottom)}" stroke="${this.p.edge}" stroke-width="1.75"/>${pointsUp ? `<circle cx="${n(up.x)}" cy="${n(top + 3)}" r="3.5" fill="${this.p.edge}"/>` : ""}${node.edge ? text((up.x + x) / 2, (top + bottom) / 2, node.edge, { color: this.p.fg, mono: true, weight: 500, halo: this.p.bg }) : ""}`;
    });
    const boxes = all.map(({ node, x, y, width: w }) => {
      const c = toneColors(node.tone, this.theme);
      const dash = node.tone === "off" || node.tone === "bad" ? ' stroke-dasharray="5 4"' : "";
      const ring =
        node.tone === "current"
          ? `<rect x="${n(x - w / 2 - 4)}" y="${n(y - NODE_HEIGHT / 2 - 4)}" width="${n(w + 8)}" height="${NODE_HEIGHT + 8}" rx="19" fill="none" stroke="${c.stroke}" stroke-width="2"/>`
          : "";
      return `${ring}<rect x="${n(x - w / 2)}" y="${n(y - NODE_HEIGHT / 2)}" width="${n(w)}" height="${NODE_HEIGHT}" rx="15" fill="${c.fill}" stroke="${c.stroke}" stroke-width="${node.tone === "compare" || node.tone === "path" ? 3 : 1.75}"${dash}/>${text(x, y, node.label, { color: c.text, mono: true, weight: 500 })}${node.note ? text(x, y + NODE_HEIGHT / 2 + 10, node.note, { color: this.p.muted, size: 10.5, mono: true, halo: this.p.bg }) : ""}`;
    });
    return { width, height, body: [...links, ...boxes].join("") };
  }

  linked({ nodes, pointers }: LinkedView): Block {
    const [W, GAP, Y, H] = [56, 40, 90, 19];
    const at = new Map(nodes.map((node, i) => [node.id, i]));
    const left = (i: number) => 16 + i * (W + GAP);
    const arrow = (path: string, color: string, dash = "") =>
      `<path d="${path}" fill="none" stroke="${color}" stroke-width="1.75" marker-end="url(#arrow)"${dash}/>`;
    const parts = nodes.flatMap((node, i) => {
      const x = left(i) + W;
      const j = node.next === null ? undefined : at.get(node.next);
      const k = node.previous ? at.get(node.previous) : undefined;
      const next =
        j === undefined
          ? text(x + 12, Y, "∅", { color: this.p.muted, size: 14, mono: true })
          : arrow(
              j === i + 1
                ? `M${x} ${Y}H${left(j) - 2}`
                : j > i
                  ? `M${x - 10} ${Y - H}C${x} ${Y - 58} ${left(j)} ${Y - 58} ${left(j) + 12} ${Y - H - 2}`
                  : `M${left(i) + 12} ${Y + H}C${left(i)} ${Y + 52} ${left(j) + W} ${Y + 52} ${left(j) + W - 12} ${Y + H + 2}`,
              this.p.muted,
            );
      const back =
        k === undefined
          ? ""
          : arrow(
              k === i - 1
                ? `M${left(i)} ${Y + 11}H${left(k) + W + 2}`
                : `M${left(i) + 12} ${Y + H}C${left(i)} ${Y + 48} ${left(k) + W + 2} ${Y + 48} ${left(k) + W - 12} ${Y + H + 2}`,
              this.p.secondary,
              ' stroke-dasharray="4 3"',
            );
      return [next, back];
    });
    nodes.forEach((node, i) => {
      const names = pointers.filter((p) => p.node === node.id).map((p) => p.name);
      parts.push(
        this.box(left(i), Y - H, W, H * 2, node.tone, node.label, 15),
        names.length > 0
          ? text(left(i) + W / 2, Y + 58, `▲ ${names.join(", ")}`, {
              color: this.p.highlight,
              weight: 600,
            })
          : "",
      );
    });
    const free = pointers.filter((p) => p.node === null).map((p) => p.name);
    if (free.length > 0)
      parts.push(text(16, 20, `${free.join(", ")} → ∅`, { color: this.p.muted, anchor: "start" }));
    return {
      width: Math.max(200, left(nodes.length) + 24),
      height: 166,
      body: `<defs><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8Z" fill="${this.p.muted}"/></marker></defs>${parts.join("")}`,
    };
  }

  timeline({ rows, marks = [], end: last }: TimelineView): Block {
    const end = Math.max(1, last);
    const gap = [1, 2, 5, 10, 20, 50, 100].find((size) => end / size <= 14) ?? 200;
    const head = Math.max(30, ...rows.map((r) => monoWidth(r.label, 12) + 14));
    const at = (time: number) => head + (time / end) * 600;
    const ticks = Array.from({ length: Math.floor(end / gap) + 1 }, (_, i) => i * gap);
    const bottom = rows.length * 36;
    const parts = [
      ...ticks.map(
        (t) =>
          `<path d="M${n(at(t))} 0V${bottom}" stroke="${this.p.line}"/>${text(at(t), bottom + 12, String(t), { color: this.p.muted, size: 11, mono: true })}`,
      ),
      ...rows.flatMap((row, r) => [
        text(head - 10, r * 36 + 18, row.label, {
          color: this.p.muted,
          size: 12,
          mono: true,
          anchor: "end",
        }),
        ...row.bars.map((bar) =>
          this.box(
            at(bar.start),
            r * 36 + 4,
            Math.max(3, at(bar.end) - at(bar.start) - 2),
            28,
            bar.tone,
            bar.label,
            12,
          ),
        ),
      ]),
      ...marks.map(
        (m) =>
          `<path d="M${n(at(m.at))} 0V${bottom}" stroke="${this.p.highlight}" stroke-width="2"/>${text(at(m.at), bottom + 28, m.label, { color: this.p.highlight, size: 12, weight: 600 })}`,
      ),
    ];
    return { width: head + 620, height: bottom + 38, body: parts.join("") };
  }

  grid({ cells }: GridView): Block {
    const w = Math.max(34, ...cells.flat().map((c) => monoWidth(c.text ?? "", 12) + 10));
    return {
      width: (cells[0]?.length ?? 1) * (w + 3),
      height: cells.length * 35,
      body: cells
        .flatMap((row, r) =>
          row.map((c, i) => this.box(i * (w + 3), r * 35, w, 32, c.tone, c.text ?? "", 12)),
        )
        .join(""),
    };
  }

  buckets({ buckets }: BucketsView): Block {
    if (buckets.length === 0) return this.chips([]);
    const rows = buckets.map((b) =>
      this.chips([{ label: b.label, tone: b.tone }, ...b.items], Infinity),
    );
    return {
      width: Math.max(...rows.map((r) => r.width)),
      height: rows.length * 32,
      body: rows.map((r, i) => `<g transform="translate(0 ${i * 32})">${r.body}</g>`).join(""),
    };
  }

  view(view: View, context: GraphContext | null): Block {
    switch (view.kind) {
      case "graph":
        return this.graph(view, context);
      case "array":
        return this.array(view);
      case "table":
        return this.table(view);
      case "sequence":
        return this.sequence(view);
      case "tree":
        return this.tree(view);
      case "timeline":
        return this.timeline(view);
      case "grid":
        return this.grid(view);
      case "buckets":
        return this.buckets(view);
      case "linked":
        return this.linked(view);
      case "text":
        return this.textBlock(view);
    }
  }
}

function wrap(value: string, limit: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    if (line && line.length + word.length + 1 > limit) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, line] : lines;
}

export interface PictureOptions {
  readonly theme: Theme;
  readonly isTransparent?: boolean;
  /** Shown as the heading. */
  readonly title?: string | undefined;
  readonly caption?: string | undefined;
  readonly result?: string | undefined;
  readonly legend?: readonly (readonly [Tone, string])[] | undefined;
  /** Leaves out the titles of the views, for small previews. */
  readonly isPlain?: boolean;
}
export interface Picture {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
}

const PADDING = 24;

export function renderPicture(
  views: readonly View[],
  graph: GraphContext | null,
  options: PictureOptions,
): Picture {
  const draw = new Draw(options.theme);
  const { p } = draw;
  const blocks = views
    .map((view) => ({ title: view.title, kind: view.kind, ...draw.view(view, graph) }))
    .filter((b) => b.body);
  const inner = Math.max(options.isPlain ? 0 : 420, ...blocks.map((b) => b.width));
  let y = PADDING;
  const parts: string[] = [];
  const put = (value: string, size: number, color: string, weight = 400) => {
    for (const line of wrap(value, Math.floor(inner / (size * 0.52)))) {
      parts.push(text(PADDING, y + size * 0.7, line, { size, color, weight, anchor: "start" }));
      y += size * 1.45;
    }
  };
  if (options.title) put(options.title, 20, p.fg, 600);
  if (options.caption) put(options.caption, 14, p.muted);
  if (parts.length > 0) y += 12;
  for (const block of blocks) {
    if (!options.isPlain && block.kind !== "graph") {
      put(block.title, 13, p.fg, 600);
      y += 4;
    }
    parts.push(
      `<g transform="translate(${n(PADDING + (inner - block.width) / 2)} ${n(y)})">${block.body}</g>`,
    );
    y += block.height + 18;
  }
  if (options.result) put(`Result: ${options.result}`, 14, p.fg, 600);
  if (options.legend && options.legend.length > 0) {
    y += 8;
    let x = PADDING;
    for (const [tone, label] of options.legend) {
      const w = 26 + label.length * 7;
      if (x > PADDING && x + w > PADDING + inner) [x, y] = [PADDING, y + 22];
      parts.push(
        draw.box(x, y, 16, 14, tone, ""),
        text(x + 22, y + 7, label, { size: 12, color: p.muted, anchor: "start" }),
      );
      x += w + 12;
    }
    y += 22;
  }
  const width = Math.ceil(inner + 2 * PADDING);
  const height = Math.ceil(y - (options.legend || options.result ? 0 : 18) + PADDING);
  const background = options.isTransparent
    ? ""
    : `<rect width="${width}" height="${height}" fill="${p.bg}"/>`;
  return {
    width,
    height,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${options.title ? `<title>${escapeXml(options.title)}</title>` : ""}${background}${parts.join("")}</svg>`,
  };
}
