import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { GraphScene } from "@/components/visualization/graph-scene";
import { DEFAULT_GRAPH, DEFAULT_START } from "@/data/default-graph";
import type { AlgorithmDefinition } from "@/types/algorithm";

/** Shows the finished traversal, computed by the algorithm itself. */
export function AlgorithmPreview({ algorithm }: { algorithm: AlgorithmDefinition }) {
  const history = algorithm.run({ graph: DEFAULT_GRAPH, source: DEFAULT_START });
  const end = history.at(history.length - 1);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-surface">
      <svg
        viewBox="10 0 660 440"
        role="img"
        aria-label={`Finished ${algorithm.shortName} tree on the example graph`}
        className="block w-full border-b bg-bg bg-grid"
      >
        <GraphScene graph={DEFAULT_GRAPH} step={end} startId={DEFAULT_START} />
      </svg>
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm text-muted">{algorithm.category}</p>
        <h3 className="mt-1 text-xl font-semibold">{algorithm.name}</h3>
        <p className="mt-2 leading-relaxed text-muted">{algorithm.description}</p>
        <p className="mt-4 text-sm">
          <span className="text-muted">Visits </span>
          <span className="font-mono font-medium">{end?.traversalOrder.join(" → ")}</span>
        </p>
        <dl className="mt-4 mb-6 flex gap-10 text-sm">
          <div>
            <dt className="text-muted">Time</dt>
            <dd className="font-mono font-medium">{algorithm.timeComplexity}</dd>
          </div>
          <div>
            <dt className="text-muted">Auxiliary space</dt>
            <dd className="font-mono font-medium">{algorithm.spaceComplexity}</dd>
          </div>
        </dl>
        <div className="mt-auto">
          <ButtonLink href={`/playground?algorithm=${algorithm.id}`} variant="secondary">
            Visualize {algorithm.shortName}
            <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
