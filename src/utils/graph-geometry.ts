import type { Point } from "@/types/graph";

export const VERTEX_RADIUS = 22;
const ARROW_LENGTH = 11;
const ARROW_HALF_WIDTH = 5.5;
const CURVE_OFFSET = 34;

export interface EdgeGeometry {
  readonly path: string;
  readonly arrow: string | null;
  /** Point at a fraction of the way along the edge. */
  readonly pointAt: (t: number) => Point;
}

interface EdgeOptions {
  readonly directed: boolean;
  /** Bends the edge so a reciprocal pair (A→B and B→A) does not overlap. */
  readonly curved: boolean;
}

export function edgeGeometry(
  from: Point,
  to: Point,
  { directed, curved }: EdgeOptions,
): EdgeGeometry {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const offset = curved ? CURVE_OFFSET : 0;
  const control = {
    x: (from.x + to.x) / 2 - ((to.y - from.y) / length) * offset,
    y: (from.y + to.y) / 2 + ((to.x - from.x) / length) * offset,
  };
  const start = towards(from, control, VERTEX_RADIUS);
  const tip = towards(to, control, VERTEX_RADIUS + (directed ? 3 : 0));
  const end = directed ? towards(tip, control, ARROW_LENGTH - 1) : tip;

  return {
    path: `M${xy(start)}Q${xy(control)} ${xy(end)}`,
    arrow: directed ? arrowHead(tip, control) : null,
    pointAt: (t) => {
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
      return {
        x: Number((a * start.x + b * control.x + c * tip.x).toFixed(1)),
        y: Number((a * start.y + b * control.y + c * tip.y).toFixed(1)),
      };
    },
  };
}

/** Positions tried for a weight, the middle first. */
const LABEL_POSITIONS = [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75];
const VERTEX_CLEARANCE = VERTEX_RADIUS + 14;
const LABEL_CLEARANCE = 24;

/** Places one label per edge, away from vertices and from the labels placed before it. */
export function placeLabels(
  geometries: readonly EdgeGeometry[],
  vertices: readonly Point[],
): Point[] {
  const placed: Point[] = [];
  for (const { pointAt } of geometries) {
    let best = pointAt(0.5);
    let bestRoom = -Infinity;
    for (const t of LABEL_POSITIONS) {
      const at = pointAt(t);
      const distance = (p: Point) => Math.hypot(p.x - at.x, p.y - at.y);
      // At least 1 means that nothing is too close.
      const room = Math.min(
        1,
        ...vertices.map((v) => distance(v) / VERTEX_CLEARANCE),
        ...placed.map((p) => distance(p) / LABEL_CLEARANCE),
      );
      if (room > bestRoom) [best, bestRoom] = [at, room];
    }
    placed.push(best);
  }
  return placed;
}

function towards(from: Point, to: Point, distance: number): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return {
    x: from.x + ((to.x - from.x) / length) * distance,
    y: from.y + ((to.y - from.y) / length) * distance,
  };
}

function arrowHead(tip: Point, origin: Point): string {
  const base = towards(tip, origin, ARROW_LENGTH);
  const nx = ((tip.y - base.y) / ARROW_LENGTH) * ARROW_HALF_WIDTH;
  const ny = (-(tip.x - base.x) / ARROW_LENGTH) * ARROW_HALF_WIDTH;
  return [tip, { x: base.x + nx, y: base.y + ny }, { x: base.x - nx, y: base.y - ny }]
    .map(xy)
    .join(" ");
}

// Rounded so server and client markup are identical.
const xy = ({ x, y }: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** A view box around all vertices, with room for labels and notes, never tighter than needed. */
export function fitBox(points: readonly Point[]): string {
  if (points.length === 0) return "0 0 400 260";
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = VERTEX_RADIUS + 36;
  const width = Math.max(320, Math.max(...xs) - Math.min(...xs) + 2 * pad);
  const height = Math.max(200, Math.max(...ys) - Math.min(...ys) + 2 * pad);
  const x = (Math.min(...xs) + Math.max(...xs) - width) / 2;
  const y = (Math.min(...ys) + Math.max(...ys) - height) / 2;
  return [x, y, width, height].map((n) => Math.round(n)).join(" ");
}
