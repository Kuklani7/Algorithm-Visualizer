import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { SiteShell } from "@/components/layout/site-shell";
import { CorrectnessPage } from "@/components/learn/correctness-page";

export const metadata: Metadata = {
  title: "Why is it correct?",
  description: "Invariants and proofs of algorithms, checked on every step of a real run.",
  ...seo("/correctness"),
};

export default async function Page({ searchParams }: PageProps<"/correctness">) {
  const { algorithm } = await searchParams;
  const requested = typeof algorithm === "string" ? algorithm : null;
  return (
    <SiteShell wide>
      <CorrectnessPage key={requested} requested={requested} />
    </SiteShell>
  );
}
