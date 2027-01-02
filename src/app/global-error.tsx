"use client";

import "./globals.css";

/** Replaces the whole document when even the layout fails, so it depends on nothing else. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans">
        <title>AlgoScope stopped working</title>
        <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
          <h1 className="text-3xl font-semibold">AlgoScope stopped working</h1>
          <p className="mt-3 leading-relaxed text-muted">
            Your saved data is not affected. Try again, or reload the page.
          </p>
          <p className="mt-6">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg bg-primary px-4 py-2 font-medium text-on-primary"
            >
              Try again
            </button>
          </p>
        </main>
      </body>
    </html>
  );
}
