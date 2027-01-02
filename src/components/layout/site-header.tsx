import { GitHubLink } from "@/components/ui/github-link";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cx } from "@/utils/format";
import { MobileMenu, NavLinks } from "./nav-links";

export function SiteHeader({ wide = false }: { wide?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-bg/90 backdrop-blur">
      <div
        className={cx(
          "mx-auto flex h-14 items-center gap-3 px-4 sm:gap-6 sm:px-6 md:gap-3 lg:gap-6",
          wide ? "max-w-[110rem]" : "max-w-6xl",
        )}
      >
        <Logo compact />
        <NavLinks />
        <div className="ml-auto flex items-center">
          <GitHubLink />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
