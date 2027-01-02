import type { Metadata } from "next";
import { seo } from "@/data/seo";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { SiteShell } from "@/components/layout/site-shell";
import { FEATURE_FLAGS } from "@/data/feature-flags";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What AlgoScope stores, where it stores it, and what leaves your browser.",
  ...seo("/privacy"),
};

const H2 = "text-xl font-semibold tracking-tight";

/** Describes this deployment: the optional parts appear only where they are switched on. */
export default function Page() {
  const { analytics, cloud, tutor } = FEATURE_FLAGS;
  return (
    <SiteShell>
      <PageHeader title="Privacy">
        <p>
          AlgoScope works without an account. What you enter stays in your browser unless you send
          it somewhere yourself.
        </p>
      </PageHeader>
      <div className="max-w-[70ch] space-y-9 pb-16 leading-relaxed">
        <section>
          <h2 className={H2}>What is stored in your browser</h2>
          <p className="mt-2 text-muted">
            Settings, favorites, recently opened algorithms, saved workspaces, notes, exercises,
            benchmark results and learning progress. AlgoScope sets no cookies for this: it uses the
            local storage and IndexedDB of your browser. You can export or delete all of it on the{" "}
            <Link href="/settings" className="font-medium text-secondary hover:underline">
              settings page
            </Link>
            .
          </p>
        </section>
        <section>
          <h2 className={H2}>What a shared link contains</h2>
          <p className="mt-2 text-muted">
            The input, the chosen algorithm and the step are part of the link itself. They are in
            the section after the # sign, which browsers do not send to a server. Everyone who has
            the link can read them, so do not put private data into an input you share. Notes are
            only included if you choose to.
          </p>
        </section>
        <section>
          <h2 className={H2}>What the server sees</h2>
          <p className="mt-2 text-muted">
            Like every website, the hosting provider receives the address of the pages you open,
            your IP address and the name of your browser. AlgoScope does not add anything to this.
          </p>
        </section>
        <section>
          <h2 className={H2}>Statistics</h2>
          <p className="mt-2 text-muted">
            {analytics
              ? "This site counts page views with Vercel Web Analytics, without cookies. The part of the address after the # sign and search parameters are removed first. Inputs, notes and results are never sent."
              : "This site does not count visits and uses no analytics."}
          </p>
        </section>
        <section>
          <h2 className={H2}>Accounts and synchronization</h2>
          <p className="mt-2 text-muted">
            {cloud
              ? "You can create an account to keep workspaces, notes, exercises, benchmarks and progress on a server run by Supabase. Nothing is uploaded before you sign in and start a synchronization. You can export the data and delete the account with everything in it on the settings page. In a classroom, your chosen name and your answers go to the person who leads it and are not stored."
              : "This site has no accounts and no synchronization. The classroom connects tabs of the same browser only."}
          </p>
        </section>
        <section>
          <h2 className={H2}>Tutor</h2>
          <p className="mt-2 text-muted">
            {tutor
              ? "Questions to the tutor are sent to Anthropic, together with the algorithm, the input and the step you are looking at. Notes, saved workspaces and progress are not sent. AlgoScope does not store the conversation."
              : "Explanations are written in advance or computed from the execution. No AI service is used."}
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
