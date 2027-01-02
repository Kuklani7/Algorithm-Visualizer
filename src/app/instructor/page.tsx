import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { InstructorPage } from "@/components/exercises/instructor-page";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Instructor tools",
  description: "Build exercises on algorithms and share them with a link.",
  ...seo("/instructor"),
};

export default function Page() {
  return (
    <SiteShell wide>
      <InstructorPage />
    </SiteShell>
  );
}
