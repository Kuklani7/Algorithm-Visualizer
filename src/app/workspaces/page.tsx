import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/site-shell";
import { WorkspacesPage } from "@/components/library/workspaces-page";

export const metadata: Metadata = {
  title: "Saved workspaces",
  description: "Inputs, comparisons and benchmarks you have saved in this browser.",
  robots: { index: false },
};

export default function Page() {
  return (
    <SiteShell>
      <WorkspacesPage />
    </SiteShell>
  );
}
