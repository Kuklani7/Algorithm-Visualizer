import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { SiteShell } from "@/components/layout/site-shell";
import { RecommendPage } from "@/components/learn/recommend-page";

export const metadata: Metadata = {
  title: "Which algorithm should I use?",
  description:
    "Answer a few questions about a problem and get a recommendation with its assumptions.",
  ...seo("/recommend"),
};

export default function Page() {
  return (
    <SiteShell>
      <RecommendPage />
    </SiteShell>
  );
}
