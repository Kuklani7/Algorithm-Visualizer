import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { SiteShell } from "@/components/layout/site-shell";
import { ChallengesPage } from "@/components/learn/challenges-page";

export const metadata: Metadata = {
  title: "Challenges",
  description:
    "Problems about algorithms and data structures with generated data, hints and explanations.",
  ...seo("/challenges"),
};

export default async function Page({ searchParams }: PageProps<"/challenges">) {
  const { id } = await searchParams;
  const requested = typeof id === "string" ? id : null;
  return (
    <SiteShell>
      <ChallengesPage key={requested} requested={requested} />
    </SiteShell>
  );
}
