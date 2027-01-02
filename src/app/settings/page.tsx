import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/site-shell";
import { SettingsPage } from "@/components/settings/settings-page";

export const metadata: Metadata = {
  title: "Settings",
  description: "Theme, text size, speed, language and the data in this browser.",
  robots: { index: false },
};

export default function Page() {
  return (
    <SiteShell>
      <SettingsPage />
    </SiteShell>
  );
}
