import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { Pseudocode } from "@/components/visualization/pseudocode";
import type { AlgorithmContent } from "@/data/algorithm-content";
import type { AlgorithmDefinition } from "@/types/algorithm";

interface AlgorithmArticleProps {
  algorithm: AlgorithmDefinition;
  content: AlgorithmContent;
}

export function AlgorithmArticle({ algorithm, content }: AlgorithmArticleProps) {
  return (
    <article id={algorithm.id} className="scroll-mt-20 border-t py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl font-semibold tracking-tight">
          {algorithm.name} <span className="font-normal text-muted">({algorithm.shortName})</span>
        </h2>
        <ButtonLink href={`/playground?algorithm=${algorithm.id}`}>
          Visualize {algorithm.shortName}
          <ArrowRight className="size-4" aria-hidden="true" />
        </ButtonLink>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="max-w-[68ch] space-y-8">
          <Topic title="The problem">
            <p>{content.problem}</p>
          </Topic>
          <Topic title="The idea">
            <p>{content.intuition}</p>
          </Topic>
          <Topic title="How it works">
            <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-primary">
              {content.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Topic>
          <Topic title={`Time complexity: ${algorithm.timeComplexity}`}>
            <p>{content.timeAnalysis}</p>
          </Topic>
          <Topic title={`Auxiliary space complexity: ${algorithm.spaceComplexity}`}>
            <p>{content.spaceAnalysis}</p>
          </Topic>
          <Topic title="Common applications">
            <BulletList items={content.applications} />
          </Topic>
        </div>

        <div className="space-y-8">
          <div className="overflow-hidden rounded-xl border bg-surface">
            <Pseudocode code={algorithm.pseudocode} />
          </div>
          <Topic title="Advantages">
            <BulletList items={content.advantages} />
          </Topic>
          <Topic title="Limitations">
            <BulletList items={content.limitations} />
          </Topic>
        </div>
      </div>
    </article>
  );
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <div className="leading-relaxed text-muted">{children}</div>
    </section>
  );
}

function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
