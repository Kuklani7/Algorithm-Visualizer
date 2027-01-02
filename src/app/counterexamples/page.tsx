import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { CounterexamplePage } from "@/components/counterexamples/counterexample-page";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Counterexamples",
  description: "Find inputs on which a plausible strategy fails, and see where it goes wrong.",
  ...seo("/counterexamples"),
};

export default async function Page({ searchParams }: PageProps<"/counterexamples">) {
  const { problem, strategy } = await searchParams;
  const requested = {
    problem: typeof problem === "string" ? problem : null,
    strategy: typeof strategy === "string" ? strategy : null,
  };
  return (
    <SiteShell wide>
      <CounterexamplePage
        key={`${requested.problem}-${requested.strategy}`}
        requested={requested}
      />
    </SiteShell>
  );
}
