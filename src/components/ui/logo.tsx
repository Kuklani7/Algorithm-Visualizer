import Link from "next/link";
import { SITE } from "@/data/site";
import { cx } from "@/utils/format";

/** The letter A drawn as a five-vertex graph. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="4 3 24 26" className={className} aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeWidth="2.2">
        <path d="M16 7 7 25M16 7l9 18" className="stroke-primary" />
        <path d="M11.5 17h9" className="stroke-secondary" />
      </g>
      <g className="fill-primary">
        <circle cx="16" cy="7" r="3.4" />
        <circle cx="7" cy="25" r="3" />
        <circle cx="25" cy="25" r="3" />
      </g>
      <g className="fill-secondary">
        <circle cx="11.5" cy="16.5" r="2.3" />
        <circle cx="20.5" cy="16.5" r="2.3" />
      </g>
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label={`${SITE.name} home`}
      className="flex shrink-0 items-center gap-2 rounded-md text-[1.05rem] font-semibold tracking-tight"
    >
      <LogoMark className="size-7" />
      <span className={cx(compact && "max-sm:hidden")}>{SITE.name}</span>
    </Link>
  );
}
