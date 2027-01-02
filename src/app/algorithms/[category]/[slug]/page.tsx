import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { seo } from "@/data/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_ENTRIES, CATEGORIES } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { AlgorithmArticle } from "@/components/education/algorithm-article";
import { AlgorithmTools } from "@/components/education/algorithm-tools";
import { TraversalComparison } from "@/components/education/traversal-comparison";
import { FavoriteButton } from "@/components/explorer/favorite-button";
import { SiteShell } from "@/components/layout/site-shell";
import { AlgorithmWorkspace } from "@/components/workspace/algorithm-workspace";
import { ALGORITHM_CONTENT } from "@/content";

type Props = PageProps<"/algorithms/[category]/[slug]">;

export const dynamicParams = false;
export const generateStaticParams = () =>
  ALL_ENTRIES.map(({ category, id }) => ({ category, slug: id }));

async function find({ params }: Pick<Props, "params">) {
  const { category, slug } = await params;
  return ALL_ENTRIES.find((e) => e.id === slug && e.category === category);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const entry = await find(props);
  return entry
    ? {
        title: `${entry.name} visualization`,
        description: entry.description,
        ...seo(entry.href, entry.id),
      }
    : {};
}

// Read at build time. As real source files, the examples can be run by tests.
const readCode = (file: string) =>
  readFile(path.join(process.cwd(), "src/content/code", file), "utf8");

export default async function AlgorithmPage(props: Props) {
  const entry = await find(props);
  if (!entry) notFound();
  const [algorithm, java, python, cpp, typescript] = await Promise.all([
    loadAlgorithm(entry.id),
    readCode(`${entry.id}.java`),
    readCode(`${entry.id}.py`),
    readCode(`${entry.id}.cpp`),
    readCode(`${entry.id}.ts`),
  ]);
  return (
    <SiteShell
      lead={
        <>
          <header className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
            <h1 className="text-xl font-semibold tracking-tight">{entry.name}</h1>
            <p className="text-sm text-muted">
              <Link
                href={`/algorithms/${entry.category}`}
                className="rounded font-medium text-secondary hover:underline"
              >
                {CATEGORIES[entry.category].name}
              </Link>{" "}
              · {entry.subcategory} · {entry.difficulty}
            </p>
            <div className="ml-auto">
              <FavoriteButton id={entry.id} name={entry.name} />
            </div>
          </header>
          <AlgorithmWorkspace algorithmId={entry.id} />
        </>
      }
    >
      <p className="max-w-[70ch] pt-12 text-lg leading-relaxed">{entry.description}</p>
      <AlgorithmTools id={entry.id} />
      <AlgorithmArticle
        entry={entry}
        content={ALGORITHM_CONTENT[entry.id]}
        pseudocode={algorithm.pseudocode}
        code={{ java, python, cpp, typescript }}
      />
      {(entry.id === "bfs" || entry.id === "dfs") && <TraversalComparison />}
    </SiteShell>
  );
}
