import { GitHubIcon } from "@/components/ui/github-link";
import { Logo } from "@/components/ui/logo";
import { SITE } from "@/data/site";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-8 text-sm text-muted sm:px-6">
        <div className="text-fg">
          <Logo />
        </div>
        <p>
          © {new Date().getFullYear()} {SITE.name}. Developed by {SITE.author}.
        </p>
        <a
          href={SITE.repository}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded transition-colors hover:text-fg"
        >
          <GitHubIcon className="size-4" />
          GitHub repository
        </a>
      </div>
    </footer>
  );
}
