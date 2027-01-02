import type { Metadata } from "next";
import { seo } from "@/data/seo";
import Link from "next/link";
import { ALL_ENTRIES, getEntry } from "@/algorithms/catalog";
import { ComplexityTable } from "@/components/complexity/complexity-table";
import { GrowthDemo } from "@/components/complexity/growth-demo";
import { PageHeader } from "@/components/layout/page-header";
import { SiteShell } from "@/components/layout/site-shell";
import { ALGORITHM_CONTENT } from "@/content";
import { COMPLEXITY_TOPICS } from "@/data/complexity-topics";

export const metadata: Metadata = {
  title: "Complexity reference",
  description:
    "Best, average and worst running times and extra space of every algorithm, with derivations, growth rates and the notation behind them.",
  ...seo("/complexity"),
};

export default function Page() {
  const rows = ALL_ENTRIES.map((e) => ({
    id: e.id,
    name: e.name,
    href: e.href,
    category: e.category,
    best: e.cases?.best ?? e.time,
    average: e.cases?.average ?? e.time,
    worst: e.cases?.worst ?? e.time,
    space: e.space,
    stable: e.stable ?? null,
    inPlace: e.inPlace ?? null,
    restrictions: e.preconditions,
    derivation: ALGORITHM_CONTENT[e.id].time,
  }));
  return (
    <SiteShell wide>
      <PageHeader title="Complexity reference">
        <p>
          Running times and extra space of all {rows.length} algorithms and data structures. For
          data structures, the times are for one operation. If the cases do not differ in order of
          growth, they show the same bound.
        </p>
        <nav aria-label="On this page" className="mt-4">
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            {[["growth", "Growth rates"], ...COMPLEXITY_TOPICS.map((t) => [t.id, t.title])].map(
              ([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="font-medium text-secondary hover:underline">
                    {label}
                  </a>
                </li>
              ),
            )}
          </ul>
        </nav>
      </PageHeader>
      <ComplexityTable rows={rows} />
      <section id="growth" className="scroll-mt-20 pt-14">
        <h2 className="mb-2 text-2xl font-semibold tracking-tight">Growth rates</h2>
        <p className="mb-5 max-w-[75ch] leading-relaxed text-muted">
          For small n, every running time is fine. The order of growth decides what happens when the
          input gets larger.
        </p>
        <GrowthDemo />
      </section>
      <section className="pt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Theory and measurement</h2>
        <p className="mt-2 max-w-[75ch] leading-relaxed text-muted">
          A bound says nothing about a single running time. Constant factors, memory and the input
          decide which of two algorithms is faster at a given size, and an algorithm with a better
          bound can be slower on small inputs. The{" "}
          <Link href="/benchmark" className="font-medium text-secondary hover:underline">
            benchmark
          </Link>{" "}
          measures real times in your browser, counts operations, and draws the theoretical curve
          next to them.
        </p>
      </section>
      <div className="max-w-[75ch] pb-16">
        {COMPLEXITY_TOPICS.map((t) => (
          <section key={t.id} id={t.id} className="scroll-mt-20 pt-12">
            <h2 className="text-2xl font-semibold tracking-tight">{t.title}</h2>
            <div className="mt-2 space-y-3 leading-relaxed text-muted">
              {t.text.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <ul className="mt-4 space-y-2">
              {t.examples.map(([id, text]) => (
                <li key={id} className="leading-relaxed">
                  <Link
                    href={getEntry(id).href}
                    className="font-medium text-secondary hover:underline"
                  >
                    {getEntry(id).name}
                  </Link>
                  . {text}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </SiteShell>
  );
}
