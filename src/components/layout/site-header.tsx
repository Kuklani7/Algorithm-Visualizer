import { GitHubLink } from "@/components/ui/github-link";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Logo compact />
        <NavLinks />
        <div className="ml-auto flex items-center">
          <GitHubLink />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
