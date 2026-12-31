"use client";

import { Moon, Sun } from "lucide-react";
import { toggleTheme } from "@/utils/theme";
import { iconButtonClass } from "./icon-button";
import { Tooltip } from "./tooltip";

// The class on <html> is the only source of truth. CSS picks the icon, so the server
// markup is the same for both themes and hydration cannot mismatch.
export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark theme"
      className={iconButtonClass()}
    >
      <Sun className="hidden size-4.5 dark:block" aria-hidden="true" />
      <Moon className="size-4.5 dark:hidden" aria-hidden="true" />
      <Tooltip side="bottom" align="end">
        Switch theme
      </Tooltip>
    </button>
  );
}
