import type { Metadata } from "next";
import { ExercisePage } from "@/components/exercises/exercise-page";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Exercise",
  description: "An exercise that somebody has shared with you.",
  robots: { index: false },
};

export default function Page() {
  return (
    <SiteShell wide>
      <ExercisePage />
    </SiteShell>
  );
}
