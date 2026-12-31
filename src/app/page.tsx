import { ArrowRight } from "lucide-react";
import { ALGORITHM_LIST } from "@/algorithms";
import { AlgorithmPreview } from "@/components/landing/algorithm-preview";
import { HeroTraversal } from "@/components/landing/hero-traversal";
import { SiteShell } from "@/components/layout/site-shell";
import { ButtonLink } from "@/components/ui/button-link";
import { FEATURES } from "@/data/features";
import { SITE } from "@/data/site";

export default function HomePage() {
  return (
    <SiteShell>
      <section className="grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-20">
        <div>
          <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl">
            Draw a graph. Watch the algorithm work through it.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">
            AlgoScope runs graph algorithms on graphs you build and shows every operation: what is
            in the queue, which line is executing, and why each vertex comes next.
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

      <section aria-labelledby="algorithms" className="border-t py-14">
        <h2 id="algorithms" className="text-2xl font-semibold tracking-tight">
          Same graph, two different searches
        </h2>
        <p className="mt-2 max-w-[62ch] leading-relaxed text-muted">
          Both start at A and break ties alphabetically. The green edges show how each one reached
          every vertex.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {ALGORITHM_LIST.map((algorithm) => (
            <AlgorithmPreview key={algorithm.id} algorithm={algorithm} />
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
