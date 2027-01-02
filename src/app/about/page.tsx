import type { Metadata } from "next";
import { seo } from "@/data/seo";
import Link from "next/link";
import { ALL_ENTRIES, CATEGORY_IDS, entriesIn } from "@/algorithms/catalog";
import { PageHeader } from "@/components/layout/page-header";
import { SiteShell } from "@/components/layout/site-shell";
import { DOCUMENTATION_URL, SITE } from "@/data/site";

export const metadata: Metadata = {
  title: "About",
  description: "What AlgoScope is, how it works, what it cannot do, and who made it.",
  ...seo("/about"),
};

const LINK = "font-medium text-secondary hover:underline";
const STACK = [
  ["Next.js and React", "pages that are built ahead of time, and the interface"],
  ["TypeScript", "the algorithms themselves, without any framework around them"],
  ["Tailwind CSS", "one set of color and spacing tokens for both themes"],
  ["SVG and D3", "graphs, trees and charts"],
  ["Web Workers", "benchmarks and counterexample searches in the background"],
  ["IndexedDB", "workspaces, notes and progress in your own browser"],
] as const;

export default function Page() {
  const structures = entriesIn("data-structures").length;
  return (
    <SiteShell>
      <PageHeader title="About AlgoScope">
        <p>
          AlgoScope runs {ALL_ENTRIES.length - structures} algorithms and {structures} data
          structures in {CATEGORY_IDS.length} categories on input you choose, and shows every
          operation on the way.
        </p>
      </PageHeader>
      <div className="max-w-[70ch] space-y-10 pb-16 leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold tracking-tight">How it works</h2>
          <p className="mt-2 text-muted">
            Nothing on these pages is a recorded animation. An algorithm runs on your input and
            notes down each operation with its state and its reason. The visualization, the
            comparison, the practice questions and the counterexamples all read that same record.
            Benchmarks are the exception: they time separate implementations that do no such
            bookkeeping, because it would distort the result.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight">What it cannot do</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted marker:text-primary">
            <li>Inputs are limited in size, so that a drawing stays readable.</li>
            <li>
              Running times are measured in your browser. They describe these implementations on
              your device, not the algorithms in general.
            </li>
            <li>
              A search that finds no counterexample does not prove that a strategy is correct.
            </li>
            <li>The reference code is for reading. The site does not run code you write.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight">Who made it</h2>
          <p className="mt-2 text-muted">
            {SITE.author} studies computer science at the University at Buffalo. The project comes
            from teaching and learning algorithms: a finished result is easy to look up, but the
            reason for each step is what students ask about. This is a personal project and is not
            affiliated with or endorsed by the university.
          </p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            <a href={SITE.portfolio} target="_blank" rel="noreferrer" className={LINK}>
              Portfolio
            </a>
            <a href={SITE.repository} target="_blank" rel="noreferrer" className={LINK}>
              Source code
            </a>
            <a href={DOCUMENTATION_URL} target="_blank" rel="noreferrer" className={LINK}>
              Documentation
            </a>
            <Link href="/privacy" className={LINK}>
              Privacy
            </Link>
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight">What it is built with</h2>
          <dl className="mt-3 divide-y border-y">
            {STACK.map(([name, use]) => (
              <div key={name} className="gap-6 py-2 sm:flex">
                <dt className="w-44 shrink-0 font-medium">{name}</dt>
                <dd className="text-muted">{use}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </SiteShell>
  );
}
