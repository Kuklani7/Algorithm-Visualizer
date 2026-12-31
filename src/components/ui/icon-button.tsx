import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/utils/format";
import { Tooltip } from "./tooltip";

export function iconButtonClass(active = false) {
  return cx(
    "group relative inline-flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-35",
    active ? "bg-primary text-on-primary" : "text-muted hover:bg-raised hover:text-fg",
  );
}

interface IconButtonProps extends Omit<ComponentProps<"button">, "children"> {
  icon: LucideIcon;
  label: string;
  /** Tooltip text when it should say more than the label, e.g. a shortcut. */
  hint?: string;
  active?: boolean;
  tooltip?: Omit<ComponentProps<typeof Tooltip>, "children">;
}

export function IconButton({
  icon: Icon,
  label,
  hint,
  active,
  tooltip,
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(iconButtonClass(active), className)}
      {...props}
    >
      <Icon className="size-4.5" aria-hidden="true" />
      <Tooltip {...tooltip}>{hint ?? label}</Tooltip>
    </button>
  );
}
