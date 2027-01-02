"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { CommandButton } from "@/components/command/command-palette";
import { GitHubLink } from "@/components/ui/github-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { DASHBOARD_LINK, MENUS, PAGE_LINKS, type NavLink } from "@/data/site";
import { cx } from "@/utils/format";

const isCurrent = (pathname: string, { href }: NavLink) => {
  // Links to a part of a page belong to that page's own entry.
  if (/[?#]/.test(href)) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
};

/**
 * Open state of a menu. It closes with Escape, with a click elsewhere, when the focus leaves
 * it, and after a link has been followed.
 */
function useMenu() {
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    const isOutside = (target: EventTarget | null) =>
      target instanceof Node && !container.current?.contains(target);
    const onPointer = (e: PointerEvent) => isOutside(e.target) && setIsOpen(false);
    const onFocus = (e: FocusEvent) => isOutside(e.target) && setIsOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setIsOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);
  return {
    container,
    button,
    isOpen,
    toggle: () => setIsOpen(!isOpen),
    close: () => setIsOpen(false),
  };
}

const ITEM = "rounded-md px-2 py-1.5 text-sm font-medium transition-colors xl:px-3";
const tone = (isActive: boolean) => (isActive ? "text-fg" : "text-muted hover:text-fg");

/** The navigation on wide windows. Others use `MobileMenu`. */
export function NavLinks() {
  const pathname = usePathname();
  const link = (item: NavLink) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
      // The logo also links home, so Home can go when space is short.
      className={cx(ITEM, item.href === "/" && "max-xl:hidden", tone(isCurrent(pathname, item)))}
    >
      {item.label}
    </Link>
  );
  return (
    <nav aria-label="Main" className="flex items-center max-lg:hidden">
      {PAGE_LINKS.map(link)}
      {MENUS.map((menu) => (
        <NavMenu key={menu.id} {...menu} pathname={pathname} />
      ))}
      {link(DASHBOARD_LINK)}
    </nav>
  );
}

function NavMenu({
  id,
  label,
  links,
  pathname,
}: {
  id: string;
  label: string;
  links: readonly NavLink[];
  pathname: string;
}) {
  const { container, button, isOpen, toggle, close } = useMenu();
  return (
    <div ref={container} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={isOpen}
        aria-controls={`${id}-menu`}
        onClick={toggle}
        className={cx(
          ITEM,
          "flex items-center gap-1",
          tone(isOpen || links.some((l) => isCurrent(pathname, l))),
        )}
      >
        {label}
        <ChevronDown
          className={cx("size-3.5 transition-transform", isOpen && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      <ul
        id={`${id}-menu`}
        hidden={!isOpen}
        className="absolute top-full left-0 mt-2 max-h-[calc(100dvh-5rem)] w-80 overflow-y-auto rounded-xl border bg-surface p-1.5 shadow-lg"
      >
        {links.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              onClick={close}
              className="block rounded-lg px-3 py-2 hover:bg-raised aria-[current=page]:bg-raised"
            >
              <span className="block text-sm font-medium">{item.label}</span>
              <span className="block text-sm text-muted">{item.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Search, repository, theme and, on small windows, the menu. */
export function HeaderTools({ className }: { className?: string }) {
  return (
    <div className={cx("flex items-center", className)}>
      <CommandButton />
      <span className="max-sm:hidden">
        <GitHubLink />
      </span>
      <ThemeToggle />
      <MobileMenu />
    </div>
  );
}

export function MobileMenu() {
  const pathname = usePathname();
  const { container, button, isOpen, toggle, close } = useMenu();
  const Icon = isOpen ? X : Menu;
  const link = (item: NavLink) => (
    <li key={item.href}>
      <Link
        href={item.href}
        aria-current={pathname === item.href ? "page" : undefined}
        onClick={close}
        className="block rounded-lg px-3 py-2.5 font-medium hover:bg-raised aria-[current=page]:bg-raised"
      >
        {item.label}
      </Link>
    </li>
  );
  return (
    <div ref={container} className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-label="Menu"
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        onClick={toggle}
        className="grid size-9 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg"
      >
        <Icon className="size-5" aria-hidden="true" />
      </button>
      <nav
        id="mobile-menu"
        aria-label="Main"
        hidden={!isOpen}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-surface p-2 shadow-lg"
      >
        <ul className="sm:columns-2">{[...PAGE_LINKS, DASHBOARD_LINK].map(link)}</ul>
        {MENUS.map((menu) => (
          <div key={menu.id}>
            <p className="mt-2 border-t px-3 pt-3 pb-1 text-sm text-muted">{menu.label}</p>
            <ul className="sm:columns-2">{menu.links.map(link)}</ul>
          </div>
        ))}
      </nav>
    </div>
  );
}
