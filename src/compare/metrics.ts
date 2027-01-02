import type { ExecutionHistory } from "@/engine/history";
import type { Step } from "@/types/step";
import type { TreeView } from "@/types/view";

/**
 * How a number is taken from a recorded execution. Nothing here is estimated: a value is a
 * counter kept by the algorithm, the number of recorded operations of a kind, or the largest
 * size a structure had.
 */
export interface Metric {
  readonly id: string;
  readonly label: string;
  /** Name of a counter in the steps. */
  readonly counter?: string;
  /** Operations that count, by name. Used when there is no counter. */
  readonly ops?: readonly string[];
  /** Largest number of items in the sequence with one of these titles. */
  readonly peak?: readonly string[];
  /** Deepest level of a tree with this title. */
  readonly depth?: string;
}

export type MetricSeries = readonly number[] | null;

function treeDepth({ nodes, roots }: TreeView): number {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depth = (id: string | null): number =>
    id === null ? 0 : 1 + Math.max(0, ...(byId.get(id)?.children ?? []).map(depth));
  return Math.max(0, ...roots.map(depth));
}

function readStep(metric: Metric, step: Step): number | null {
  if (metric.counter !== undefined) {
    const value = step.counters?.[metric.counter] ?? step.vars?.[metric.counter];
    if (typeof value === "number") return value;
  }
  for (const view of step.views) {
    if (metric.peak && view.kind === "sequence" && metric.peak.includes(view.title))
      return view.items.length;
    if (metric.depth !== undefined && view.kind === "tree" && view.title === metric.depth)
      return treeDepth(view);
  }
  return null;
}

/** The value of a metric after every step, or null when the algorithm does not have it. */
export function measure(metrics: readonly Metric[], history: ExecutionHistory): MetricSeries[] {
  const steps = Array.from({ length: history.length }, (_, i) => history.at(i));
  return metrics.map((metric) => {
    let seen = false;
    let value = 0;
    let operations = 0;
    const isPeak = metric.peak !== undefined || metric.depth !== undefined;
    const series = steps.map((step) => {
      if (!step) return value;
      const read = readStep(metric, step);
      if (read !== null) {
        seen = true;
        value = isPeak ? Math.max(value, read) : read;
      } else if (metric.ops?.includes(step.op)) operations++;
      return read === null && metric.ops && !seen ? operations : value;
    });
    return seen || operations > 0 ? series : null;
  });
}
