import type { ReactNode } from "react";
import { cx } from "@/utils/format";

/** A bordered block with a heading. */
export function Panel({
  title,
  actions,
  children,
  className,
  level = 2,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section aria-label={title} className={cx("min-w-0 rounded-xl border bg-surface", className)}>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-4 py-1.5">
        <Heading className="text-sm font-semibold">{title}</Heading>
        {actions}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}
