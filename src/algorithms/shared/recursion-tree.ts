import type { Tone, TreeView } from "@/types/view";

interface Call {
  readonly id: string;
  label: string;
  note?: string;
  tone: Tone;
  readonly children: string[];
}

/** Records recursive calls for the recursion tree view. */
export class RecursionTree {
  readonly #calls = new Map<string, Call>();
  readonly #active: Call[] = [];
  readonly #title: string;
  readonly #slot: "stage" | "panel";
  maxDepth = 0;

  constructor(title = "Recursion tree", slot: "stage" | "panel" = "panel") {
    this.#title = title;
    this.#slot = slot;
  }

  get depth(): number {
    return this.#active.length;
  }
  get size(): number {
    return this.#calls.size;
  }

  /** Enters a call as a child of the one currently running. */
  enter(label: string): void {
    const caller = this.#active[this.#active.length - 1];
    if (caller) caller.tone = "frontier";
    const call: Call = { id: String(this.#calls.size), label, tone: "current", children: [] };
    caller?.children.push(call.id);
    this.#calls.set(call.id, call);
    this.#active.push(call);
    this.maxDepth = Math.max(this.maxDepth, this.depth);
  }

  /** Leaves the running call, optionally noting what it returned. */
  leave(note?: string, tone: Tone = "done"): void {
    const call = this.#active.pop();
    if (!call) return;
    call.tone = tone;
    if (note !== undefined) call.note = note;
    const caller = this.#active[this.#active.length - 1];
    if (caller) caller.tone = "current";
  }

  view(): TreeView {
    return {
      kind: "tree",
      title: this.#title,
      slot: this.#slot,
      roots: this.#calls.size > 0 ? ["0"] : [],
      nodes: [...this.#calls.values()].map((call) => ({ ...call, children: [...call.children] })),
    };
  }
}

/** Short label for a slice of an array. */
export function sliceLabel(values: readonly number[], limit = 4): string {
  return values.length <= limit ? values.join(" ") : `${values.slice(0, limit - 1).join(" ")} …`;
}
