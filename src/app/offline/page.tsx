import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

export default function Page() {
  return (
    <SiteShell>
      <PageHeader title="You are offline">
        <p>
          This page has not been opened on this device before, so it is not available without a
          connection. Pages and algorithms you have already opened usually are. Your saved data is
          still here.
        </p>
      </PageHeader>
      <p className="flex flex-wrap gap-x-6 gap-y-2 pb-16 font-medium text-secondary">
        <Link href="/playground" className="hover:underline">
          Playground
        </Link>
        <Link href="/workspaces" className="hover:underline">
          Saved workspaces
        </Link>
        <Link href="/" className="hover:underline">
          Start page
        </Link>
      </p>
    </SiteShell>
  );
}
