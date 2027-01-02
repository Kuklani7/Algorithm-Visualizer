import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountEntry } from "@/components/account/account-entry";
import { SiteShell } from "@/components/layout/site-shell";
import { FEATURE_FLAGS } from "@/data/feature-flags";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

/** Does not exist until Supabase is set up. */
export default function Page() {
  if (!FEATURE_FLAGS.cloud) notFound();
  return (
    <SiteShell>
      <AccountEntry />
    </SiteShell>
  );
}
