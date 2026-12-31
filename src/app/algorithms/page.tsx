import type { Metadata } from "next";
import { ALGORITHM_LIST } from "@/algorithms";
import { AlgorithmArticle } from "@/components/education/algorithm-article";
import { ComparisonTable } from "@/components/education/comparison-table";
import { SiteShell } from "@/components/layout/site-shell";
import { ALGORITHM_CONTENT } from "@/data/algorithm-content";

export const metadata: Metadata = {
  title: "Algorithms",
  description:
    "How breadth-first and depth-first search work, what they cost and when to use each.",
};

export default function AlgorithmsPage() {
  const links = [
    ...ALGORITHM_LIST.map(({ id, name }) => ({ id, label: name })),
    { id: "comparison", label: "How they differ" },
  ];
  return (
    <SiteShell>
      <header className="py-12">
        <h1 className="text-4xl font-semibold tracking-tight">Graph traversal algorithms</h1>
        <p className="mt-3 max-w-[62ch] text-lg leading-relaxed text-muted">
          A traversal visits every vertex it can reach from a starting point. The order it chooses
          determines what you learn along the way.
        </p>
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {links.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded font-medium text-secondary hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>
      </header>
      {ALGORITHM_LIST.map((algorithm) => (
        <AlgorithmArticle
          key={algorithm.id}
          algorithm={algorithm}
          content={ALGORITHM_CONTENT[algorithm.id]}
        />
      ))}
      <ComparisonTable />
    </SiteShell>
  );
}
