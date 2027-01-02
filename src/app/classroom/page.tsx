import type { Metadata } from "next";
import { ClassroomPage } from "@/components/classroom/classroom-page";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Classroom",
  description: "Lead an execution step by step and collect answers.",
  robots: { index: false },
};

export default function Page() {
  return (
    <SiteShell wide>
      <ClassroomPage />
    </SiteShell>
  );
}
