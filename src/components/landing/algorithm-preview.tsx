import { ArrowRight } from "lucide-react";
import { getEntry, shortNameOf } from "@/algorithms/catalog";
import { ButtonLink } from "@/components/ui/button-link";
import { GraphScene } from "@/components/visualization/graph-scene";
import { TRAVERSAL_EXAMPLE } from "@/data/default-graph";
import { defaultValues, execute } from "@/engine/execute";
import type { AlgorithmId, AlgorithmModule } from "@/types/algorithm";

/** Shows the finished traversal, computed by the algorithm itself. */
export function AlgorithmPreview({
  id,
  algorithm,
}: {
  id: AlgorithmId;
  algorithm: AlgorithmModule;
}) {
  const entry = getEntry(id);
  const { history } = execute(algorithm, defaultValues(algorithm));
  const end = history.at(history.length - 1);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-surface">
      <svg
        viewBox="10 0 660 440"
        role="img"
        aria-label={`Finished ${shortNameOf(entry)} tree on the example graph`}
        className="block w-full border-b bg-bg bg-grid"
      >
        <GraphScene
          input={TRAVERSAL_EXAMPLE}
          view={end?.views.find((v) => v.kind === "graph") ?? null}
          showSource
        />
      </svg>
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm text-muted">{entry.subcategory}</p>
        <h3 className="mt-1 text-xl font-semibold">{entry.name}</h3>
        <p className="mt-2 leading-relaxed text-muted">{entry.description}</p>
        <p className="mt-4 font-mono text-sm font-medium">{end?.result}</p>
        <dl className="mt-4 mb-6 flex gap-10 text-sm">
          <div>
            <dt className="text-muted">Time</dt>
            <dd className="font-mono font-medium">{entry.time}</dd>
          </div>
          <div>
            <dt className="text-muted">Auxiliary space</dt>
            <dd className="font-mono font-medium">{entry.space}</dd>
          </div>
        </dl>
        <div className="mt-auto">
          <ButtonLink href={entry.href} variant="secondary">
            Visualize {shortNameOf(entry)}
            <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
