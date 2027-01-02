"use client";

import { ProblemPage } from "@/components/app/problem-page";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <ProblemPage onRetry={reset} />;
}
