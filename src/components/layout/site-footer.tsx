import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { DOCUMENTATION_URL, FOOTER_LINKS, SITE } from "@/data/site";

const LINK = "rounded transition-colors hover:text-fg hover:underline";

export function SiteFooter() {
  return (
    <footer className="border-t print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-8 text-sm text-muted sm:px-6">
        <div className="text-fg">
          <Logo />
        </div>
        <p>
          © {new Date().getFullYear()} {SITE.name}. Developed by{" "}
          <a href={SITE.portfolio} target="_blank" rel="noreferrer" className={LINK}>
            {SITE.author}
          </a>
          .
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={LINK}>
              {l.label}
            </Link>
          ))}
          <a href={DOCUMENTATION_URL} target="_blank" rel="noreferrer" className={LINK}>
            Documentation
          </a>
          <a href={SITE.repository} target="_blank" rel="noreferrer" className={LINK}>
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
