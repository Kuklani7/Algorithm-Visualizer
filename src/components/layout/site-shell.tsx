import type { ReactNode } from "react";
import { cx } from "@/utils/format";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface SiteShellProps {
  children: ReactNode;
  /** Full-width content above the centered column. */
  lead?: ReactNode;
  /** More room for pages that show several visualizations side by side. */
  wide?: boolean;
}

export function SiteShell({ children, lead, wide = false }: SiteShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader wide={wide} />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        {lead}
        <div className={cx("mx-auto w-full px-4 sm:px-6", wide ? "max-w-[110rem]" : "max-w-6xl")}>
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
