import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface SiteShellProps {
  children: ReactNode;
  /** Full-width content above the centered column. */
  lead?: ReactNode;
}

export function SiteShell({ children, lead }: SiteShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        {lead}
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
