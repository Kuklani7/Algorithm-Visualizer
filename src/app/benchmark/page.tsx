import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { BenchmarkPage } from "@/components/benchmark/benchmark-page";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Benchmark",
  description: "Measure running times and count operations of algorithms in your own browser.",
  ...seo("/benchmark"),
};

export default function Page() {
  return (
    <SiteShell wide>
      <BenchmarkPage />
    </SiteShell>
  );
}
