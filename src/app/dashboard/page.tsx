import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/site-shell";
import { DashboardPage } from "@/components/learn/dashboard-page";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your practice results, stored in this browser.",
  robots: { index: false },
};

export default function Page() {
  return (
    <SiteShell>
      <DashboardPage />
    </SiteShell>
  );
}
