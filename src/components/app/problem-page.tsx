"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

/** What the error boundaries show. Technical details are left to the browser console. */
export function ProblemPage({ onRetry }: { onRetry: () => void }) {
  return (
    <main
      id="content"
      tabIndex={-1}
      className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-6 outline-none"
    >
      <h1 className="text-3xl font-semibold tracking-tight">This page stopped working</h1>
      <p className="mt-3 leading-relaxed text-muted">
        Something unexpected happened while it was shown. Your saved workspaces, notes and progress
        are not affected. Trying again often helps. If it does not, open the page without the link
        or input you used.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button variant="primary" className="h-10 px-4" onClick={onRetry}>
          Try again
        </Button>
        <Link href="/" className="font-medium text-secondary hover:underline">
          Go to the start page
        </Link>
      </div>
    </main>
  );
}
