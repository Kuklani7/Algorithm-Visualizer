import type { ReactNode } from "react";
import Link from "next/link";
import { cx } from "@/utils/format";

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}

export function ButtonLink({ href, children, variant = "primary" }: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex h-11 items-center gap-2 rounded-lg px-5 text-[0.95rem] font-medium transition-colors",
        variant === "primary"
          ? "bg-primary text-on-primary hover:bg-primary/85"
          : "border border-line bg-surface hover:bg-raised",
      )}
    >
      {children}
    </Link>
  );
}
