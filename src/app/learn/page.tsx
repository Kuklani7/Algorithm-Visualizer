import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { SiteShell } from "@/components/layout/site-shell";
import { PathList } from "@/components/learn/learning-paths";

export const metadata: Metadata = {
  title: "Learning paths",
  description:
    "Guided paths through sorting, graphs, greedy algorithms, dynamic programming, data structures and correctness.",
  ...seo("/learn"),
};

export default function Page() {
  return (
    <SiteShell>
      <PathList />
    </SiteShell>
  );
}
