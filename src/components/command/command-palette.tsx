"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { Search } from "lucide-react";
import { create } from "zustand";
import { iconButtonClass } from "@/components/ui/icon-button";
import { Tooltip } from "@/components/ui/tooltip";

const CommandDialog = dynamic(() => import("./command-dialog").then((m) => m.CommandDialog), {
  ssr: false,
});
const usePalette = create<{ isOpen: boolean }>()(() => ({ isOpen: false }));
const setOpen = (isOpen: boolean) => usePalette.setState({ isOpen });

/** Opens with Ctrl+K or Cmd+K on every page. The list is loaded the first time. */
export function CommandPalette() {
  const isOpen = usePalette((s) => s.isOpen);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey)
        return;
      e.preventDefault();
      setOpen(!usePalette.getState().isOpen);
    };
    // Capturing, because open dialogs keep their keys to themselves.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  return isOpen ? <CommandDialog onClose={() => setOpen(false)} /> : null;
}

export function CommandButton() {
  return (
    <button
      type="button"
      aria-label="Search and commands"
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
      className={iconButtonClass()}
    >
      <Search className="size-4.5" aria-hidden="true" />
      <Tooltip side="bottom" align="end">
        Search (Ctrl+K)
      </Tooltip>
    </button>
  );
}
