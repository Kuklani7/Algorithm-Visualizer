import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/utils/format";

interface ButtonProps extends ComponentProps<"button"> {
  icon?: LucideIcon;
  variant?: "primary" | "outline" | "ghost";
}

export function Button({
  icon: Icon,
  variant = "outline",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-45",
        variant === "primary" && "bg-primary text-on-primary enabled:hover:bg-primary/85",
        variant === "outline" && "border border-line bg-surface enabled:hover:bg-raised",
        variant === "ghost" && "text-muted enabled:hover:bg-raised enabled:hover:text-fg",
        className,
      )}
      {...props}
    >
      {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
