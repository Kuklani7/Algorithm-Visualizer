"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/data/site";
import { cx } from "@/utils/format";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center">
      {NAV_LINKS.map(({ href, label }) => {
        const isCurrent = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={cx(
              // The logo also links home, so Home can go on very narrow phones.
              href === "/" && "max-[374px]:hidden",
              "rounded-md px-2 py-1.5 text-sm font-medium transition-colors sm:px-3",
              isCurrent ? "text-fg" : "text-muted hover:text-fg",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
