import type { ReactNode } from "react";
import { cx } from "@/utils/format";

interface TooltipProps {
  children: ReactNode;
  side?: "top" | "bottom" | "right";
  align?: "center" | "end";
}

/** Place inside a `group relative` control that already has an accessible name. */
export function Tooltip({ children, side = "top", align = "center" }: TooltipProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "pointer-events-none absolute z-50 rounded-md border border-line bg-raised px-2 py-1 text-xs font-medium whitespace-nowrap text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-hover:delay-300 group-focus-visible:opacity-100",
        side === "right" && "top-1/2 left-full ml-2 -translate-y-1/2",
        side === "top" && "bottom-full mb-2",
        side === "bottom" && "top-full mt-2",
        side !== "right" && (align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"),
      )}
    >
      {children}
    </span>
  );
}
