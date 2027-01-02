import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { SiteShell } from "@/components/layout/site-shell";
import { PracticePage } from "@/components/learn/practice-page";

export const metadata: Metadata = {
  title: "Practice",
  description: "Predict the next step of an algorithm, or carry it out yourself.",
  ...seo("/practice"),
};

export default async function Page({ searchParams }: PageProps<"/practice">) {
  const { mode, algorithm } = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);
  const requested = { mode: one(mode), algorithm: one(algorithm) };
  return (
    <SiteShell wide>
      <PracticePage key={`${requested.mode}-${requested.algorithm}`} requested={requested} />
    </SiteShell>
  );
}
