import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

interface SectionProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

/** Collapsible block built on native details, so it needs no script and is keyboard accessible. */
export function Section({ title, children, defaultOpen = true }: SectionProps) {
  return (
    <details open={defaultOpen} className="group/section border-b border-line last:border-b-0">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-1.5 px-3 text-xs font-semibold hover:bg-raised [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-3.5 text-muted transition-transform group-open/section:rotate-90"
          aria-hidden="true"
        />
        <h3>{title}</h3>
      </summary>
      <div className="px-4 pb-3">{children}</div>
    </details>
  );
}
