import { Logo } from "@/components/ui/logo";
import { cx } from "@/utils/format";
import { HeaderTools, NavLinks } from "./nav-links";

export function SiteHeader({ wide = false }: { wide?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-bg/90 backdrop-blur print:hidden">
      <div
        className={cx(
          "mx-auto flex h-14 items-center gap-3 px-4 sm:px-6 xl:gap-6",
          wide ? "max-w-[110rem]" : "max-w-6xl",
        )}
      >
        <Logo compact />
        <NavLinks />
        <HeaderTools className="ml-auto" />
      </div>
    </header>
  );
}
