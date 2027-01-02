import type { Metadata } from "next";
import { ComparePage } from "@/components/compare/compare-page";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Compare",
  description: "Run two to four algorithms on the same input and watch them side by side.",
};

export default async function Page({ searchParams }: PageProps<"/compare">) {
  const { preset } = await searchParams;
  const requested = typeof preset === "string" ? preset : null;
  return (
    <SiteShell wide>
      <ComparePage key={requested} requested={requested} />
    </SiteShell>
  );
}
