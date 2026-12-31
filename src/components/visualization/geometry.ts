import type { Point } from "@/types/graph";

export const VERTEX_RADIUS = 22;
const ARROW_LENGTH = 11;
const ARROW_HALF_WIDTH = 5.5;
const CURVE_OFFSET = 34;

export interface EdgeGeometry {
  readonly path: string;
  readonly arrow: string | null;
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
  };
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
