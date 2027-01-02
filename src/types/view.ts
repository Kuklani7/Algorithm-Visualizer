import type { EdgeId, VertexId } from "./graph";

/**
 * Visual state shared by every renderer, so a color means the same thing everywhere.
 * `g0`–`g7` are categorical, for components, colors of a two-coloring and similar groups.
 */
export type Tone =
  | "idle"
  | "frontier"
  | "current"
  | "compare"
  | "done"
  | "path"
  | "bad"
  | "off"
  | "red"
  | "black"
  | GroupTone;
export type GroupTone = "g0" | "g1" | "g2" | "g3" | "g4" | "g5" | "g6" | "g7";

export function groupTone(index: number): GroupTone {
  return (["g0", "g1", "g2", "g3", "g4", "g5", "g6", "g7"] as const)[index % 8] ?? "g0";
}

interface BaseView {
  readonly title: string;
  /** `stage` views share the main area; `panel` views sit below the playback controls. */
  readonly slot?: "stage" | "panel";
}

export interface GraphView extends BaseView {
  readonly kind: "graph";
  readonly vertices: Readonly<Record<VertexId, { readonly tone: Tone; readonly note?: string }>>;
  readonly edges: Readonly<Record<EdgeId, Tone>>;
  /** Shown instead of the weight, e.g. "3/7" for flow and capacity. */
  readonly edgeLabels?: Readonly<Record<EdgeId, string>>;
  /** Draw every edge backwards (Kosaraju's transposed graph). */
  readonly reversed?: boolean;
}

export interface ArrayCell {
  readonly value: number | string;
  readonly tone: Tone;
}
export interface ArrayView extends BaseView {
  readonly kind: "array";
  readonly cells: readonly (ArrayCell | null)[];
  readonly pointers?: readonly { readonly name: string; readonly index: number }[];
  /** Brackets under the cells, e.g. the halves of a merge. */
  readonly ranges?: readonly {
    readonly from: number;
    readonly to: number;
    readonly label: string;
  }[];
  /** Label of the first index. Defaults to 0. */
  readonly firstIndex?: number;
  /** Offer vertical bars as well as cells. */
  readonly bars?: boolean;
}

export interface TableCell {
  /** `null` means "not computed yet", which is drawn differently from 0. */
  readonly value: string | null;
  readonly tone?: Tone;
  /** How the value was obtained. Cells with a note can be inspected. */
  readonly note?: string;
}
export interface TableView extends BaseView {
  readonly kind: "table";
  /** Draws a gap after every so many rows and columns, e.g. the boxes of a Sudoku. */
  readonly blocks?: number;
  readonly corner?: string;
  readonly columns: readonly string[];
  readonly rows: readonly { readonly label: string; readonly cells: readonly TableCell[] }[];
}

export interface SequenceView extends BaseView {
  readonly kind: "sequence";
  readonly hint?: string;
  readonly items: readonly { readonly id: string; readonly label: string; readonly tone?: Tone }[];
}

export interface TreeNode {
  readonly id: string;
  readonly label: string;
  readonly note?: string;
  readonly tone: Tone;
  /** `null` keeps an empty left or right position. */
  readonly children: readonly (string | null)[];
  /** Label on the link from the parent, e.g. 0 and 1 in a Huffman tree. */
  readonly edge?: string;
}
export interface TreeView extends BaseView {
  readonly kind: "tree";
  readonly roots: readonly string[];
  readonly nodes: readonly TreeNode[];
  /** Union-Find links point from child to parent. */
  readonly pointsUp?: boolean;
}

export interface TimelineBar {
  readonly id: string;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly tone: Tone;
}
export interface TimelineView extends BaseView {
  readonly kind: "timeline";
  readonly rows: readonly { readonly label: string; readonly bars: readonly TimelineBar[] }[];
  readonly marks?: readonly { readonly at: number; readonly label: string }[];
  readonly end: number;
}

export interface GridCell {
  readonly tone: Tone;
  readonly text?: string;
  readonly note?: string;
}
export interface GridView extends BaseView {
  readonly kind: "grid";
  readonly cells: readonly (readonly GridCell[])[];
}

export interface BucketsView extends BaseView {
  readonly kind: "buckets";
  readonly buckets: readonly {
    readonly label: string;
    readonly tone?: Tone;
    readonly items: readonly { readonly label: string; readonly tone?: Tone }[];
  }[];
}

export interface LinkedView extends BaseView {
  readonly kind: "linked";
  /** Nodes keep their position; only their pointers change. */
  readonly nodes: readonly {
    readonly id: string;
    readonly label: string;
    readonly tone: Tone;
    readonly next: string | null;
    /** Set for doubly linked lists. `null` is drawn as an end, like a missing `next`. */
    readonly previous?: string | null;
  }[];
  readonly pointers: readonly { readonly name: string; readonly node: string | null }[];
}

export interface TextView extends BaseView {
  readonly kind: "text";
  readonly segments: readonly { readonly text: string; readonly tone?: Tone }[];
}

export type View =
  | GraphView
  | ArrayView
  | TableView
  | SequenceView
  | TreeView
  | TimelineView
  | GridView
  | BucketsView
  | LinkedView
  | TextView;
export type ViewKind = View["kind"];
