"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { LEARN_LINKS, NAV_LINKS, type NavLink } from "@/data/site";
import { cx } from "@/utils/format";

const isCurrent = (pathname: string, { href }: NavLink) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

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

const ITEM = "rounded-md px-2 py-1.5 text-sm font-medium transition-colors lg:px-2.5 xl:px-3";
const tone = (isActive: boolean) => (isActive ? "text-fg" : "text-muted hover:text-fg");

/** The navigation from tablets upward. Phones use `MobileMenu`. */
export function NavLinks() {
  const pathname = usePathname();
  const { container, button, isOpen, toggle, close } = useMenu();
  const last = NAV_LINKS.at(-1);
  const link = (item: NavLink) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={pathname === item.href ? "page" : undefined}
      // The logo also links home, so Home can go when space is short.
      className={cx(ITEM, item.href === "/" && "max-lg:hidden", tone(isCurrent(pathname, item)))}
    >
      {item.label}
    </Link>
  );
  return (
    <nav aria-label="Main" className="flex items-center max-md:hidden">
      {NAV_LINKS.slice(0, -1).map(link)}
      <div ref={container} className="relative">
        <button
          ref={button}
          type="button"
          aria-expanded={isOpen}
          aria-controls="learn-menu"
          onClick={toggle}
          className={cx(
            ITEM,
            "flex items-center gap-1",
            tone(isOpen || LEARN_LINKS.some((l) => isCurrent(pathname, l))),
          )}
        >
          Learn
          <ChevronDown
            className={cx("size-3.5 transition-transform", isOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
        <ul
          id="learn-menu"
          hidden={!isOpen}
          className="absolute top-full right-0 mt-2 w-80 rounded-xl border bg-surface p-1.5 shadow-lg lg:right-auto lg:left-0"
        >
          {LEARN_LINKS.map((item) => (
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
      {last && link(last)}
    </nav>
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
    <div ref={container} className="md:hidden">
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
        <ul>{NAV_LINKS.map(link)}</ul>
        <p className="mt-2 border-t px-3 pt-3 pb-1 text-sm text-muted">Learn</p>
        <ul>{LEARN_LINKS.map(link)}</ul>
      </nav>
    </div>
  );
}
