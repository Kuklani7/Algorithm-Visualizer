import type { Metadata } from "next";
import Link from "next/link";
import { seo } from "@/data/seo";
import { ArrowRight } from "lucide-react";
import {
  ALL_ENTRIES,
  CATEGORIES,
  CATEGORY_IDS,
  entriesIn,
  shortNameOf,
} from "@/algorithms/catalog";
import { bfs } from "@/algorithms/graph/bfs";
import { dfs } from "@/algorithms/graph/dfs";
import { AlgorithmPreview } from "@/components/landing/algorithm-preview";
import { LearningPreview } from "@/components/landing/learning-preview";
import { HeroTraversal } from "@/components/landing/hero-traversal";
import { StartPoints } from "@/components/landing/start-points";
import { ToolPreviews } from "@/components/landing/tool-previews";
import { SiteShell } from "@/components/layout/site-shell";
import { ButtonLink } from "@/components/ui/button-link";
import { FEATURES } from "@/data/features";
import { SITE } from "@/data/site";

export const metadata: Metadata = seo("/");

export default function HomePage() {
  return (
    <SiteShell>
      <section className="grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-20">
        <div>
          <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl">
            Bring your own input. Watch the algorithm work through it.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">
            AlgoScope runs graph algorithms, sorts, dynamic programs and data structures on input
            you build, and shows every operation: what is stored, which line is executing, and why
            it comes next.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/playground">
              Launch Playground
              <ArrowRight className="size-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/algorithms" variant="secondary">
              Explore Algorithms
            </ButtonLink>
          </div>
        </div>
        <HeroTraversal />
      </section>
      <StartPoints />

      <section aria-labelledby="categories" className="py-14">
        <h2 id="categories" className="text-2xl font-semibold tracking-tight">
          {ALL_ENTRIES.length} visualizations in {CATEGORY_IDS.length} categories
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_IDS.map((id) => {
            const entries = entriesIn(id);
            return (
              <li
                key={id}
                className="relative rounded-xl border bg-surface p-5 transition-colors hover:border-muted/70"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">
                    <Link
                      href={`/algorithms/${id}`}
                      className="rounded after:absolute after:inset-0"
                    >
                      {CATEGORIES[id].name}
                    </Link>
                  </h3>
                  <span className="font-mono text-sm text-muted">{entries.length}</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {CATEGORIES[id].description}
                </p>
                <p className="mt-3 text-sm">{entries.slice(0, 4).map(shortNameOf).join(", ")}</p>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-sm text-muted">
          A few entries, such as merge sort and Kruskal, belong to two categories and are listed in
          both.
        </p>
      </section>

      <section aria-labelledby="features" className="border-t py-14">
        <h2 id="features" className="text-2xl font-semibold tracking-tight">
          {SITE.tagline}
        </h2>
        <ul className="mt-8 grid gap-x-14 gap-y-9 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 leading-relaxed text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tools" className="border-t py-14">
        <h2 id="tools" className="text-2xl font-semibold tracking-tight">
          Compare, measure, break and practice
        </h2>
        <ToolPreviews />
      </section>

      <LearningPreview />

      <section aria-labelledby="searches" className="border-t py-14">
        <h2 id="searches" className="text-2xl font-semibold tracking-tight">
          Same graph, two different searches
        </h2>
        <p className="mt-2 max-w-[62ch] leading-relaxed text-muted">
          Both start at A and break ties alphabetically. The green edges show how each one reached
          every vertex.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <AlgorithmPreview id="bfs" algorithm={bfs} />
          <AlgorithmPreview id="dfs" algorithm={dfs} />
        </div>
      </section>

      <section aria-labelledby="creator" className="border-t py-14">
        <h2 id="creator" className="text-2xl font-semibold tracking-tight">
          About the creator
        </h2>
        <p className="mt-2 max-w-[65ch] leading-relaxed text-muted">
          {SITE.author} studies computer science at the University at Buffalo and built AlgoScope to
          answer the question that a finished result leaves open: why is this the next step? It is a
          personal project, not a product of the university.
        </p>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-medium text-secondary">
          <a href={SITE.portfolio} target="_blank" rel="noreferrer" className="hover:underline">
            Portfolio
          </a>
          <a href={SITE.repository} target="_blank" rel="noreferrer" className="hover:underline">
            Source code on GitHub
          </a>
          <Link href="/about" className="hover:underline">
            How AlgoScope works
          </Link>
        </p>
      </section>
    </SiteShell>
  );
}
