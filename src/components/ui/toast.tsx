"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { Button } from "./button";

interface Toast {
  readonly id: number;
  readonly text: string;
  readonly action?: { readonly label: string; readonly run: () => void };
  /** Stays until it is used or replaced. */
  readonly isSticky: boolean;
}
const useToasts = create<{ toast: Toast | null }>()(() => ({ toast: null }));
let count = 0;

/** A short message at the bottom of the window. A new one replaces the one before. */
export function showToast(text: string, action?: Toast["action"], isSticky = false): void {
  useToasts.setState({ toast: { id: ++count, text, isSticky, ...(action && { action }) } });
}

export function ToastRegion() {
  const toast = useToasts((s) => s.toast);
  useEffect(() => {
    if (!toast || toast.isSticky) return;
    const timer = setTimeout(
      () => useToasts.setState((s) => (s.toast === toast ? { toast: null } : s)),
      toast.action ? 9000 : 4500,
    );
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-60 flex justify-center px-4 print:hidden"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 rounded-lg border bg-raised px-4 py-2.5 text-sm font-medium shadow-xl"
        >
          {toast.text}
          {toast.action && (
            <Button
              onClick={() => {
                toast.action?.run();
                useToasts.setState({ toast: null });
              }}
            >
              {toast.action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
