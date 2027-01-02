import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PATHS } from "@/learning/paths";

const SHOWN = 4;

/** The first learning paths with their modules. */
export function LearningPreview() {
  return (
    <section aria-labelledby="paths" className="border-t py-14">
      <h2 id="paths" className="text-2xl font-semibold tracking-tight">
        Learn in an order that builds up
      </h2>
      <p className="mt-2 max-w-[62ch] leading-relaxed text-muted">
        {PATHS.length} paths lead from arrays to network flows. What you run, predict and solve
        counts as progress.
      </p>
      <ol className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {PATHS.slice(0, SHOWN).map((path) => (
          <li key={path.id}>
            <h3 className="font-semibold">
              <Link href={`/learn/${path.id}`} className="hover:text-secondary hover:underline">
                {path.title}
              </Link>
            </h3>
            <ol className="mt-2 space-y-1.5 border-l-2 border-l-primary/50 pl-4 text-sm text-muted">
              {path.modules.map((m) => (
                <li key={m.title}>{m.title}</li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <Link
        href="/learn"
        className="mt-6 inline-flex items-center gap-1.5 font-medium text-secondary hover:underline"
      >
        All learning paths
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
