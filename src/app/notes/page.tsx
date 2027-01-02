import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/site-shell";
import { NotesPage } from "@/components/library/notes-page";

export const metadata: Metadata = {
  title: "Notes",
  description: "Bookmarked steps, explanations and remarks in this browser.",
  robots: { index: false },
};

export default function Page() {
  return (
    <SiteShell>
      <NotesPage />
    </SiteShell>
  );
}
