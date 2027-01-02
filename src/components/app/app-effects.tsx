"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { CommandPalette } from "@/components/command/command-palette";
import { ToastRegion } from "@/components/ui/toast";
import { FEATURE_FLAGS } from "@/data/feature-flags";
import { useSettingsStore } from "@/store/settings-store";
import { applySettings } from "@/utils/appearance";
import { registerServiceWorker } from "./service-worker";

const Analytics = dynamic(() => import("./analytics").then((m) => m.PageViews), { ssr: false });

/** What every page needs in the browser: settings, the command palette and short messages. */
export function AppEffects() {
  const isEmbed = usePathname().startsWith("/embed/");
  useEffect(() => {
    useSettingsStore.getState().load();
    // "Like the system" follows the system while the page is open.
    const scheme = window.matchMedia("(prefers-color-scheme: light)");
    const update = () => applySettings(useSettingsStore.getState().settings);
    scheme.addEventListener("change", update);
    return () => scheme.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !isEmbed) void registerServiceWorker();
  }, [isEmbed]);
  return (
    <>
      {!isEmbed && <CommandPalette />}
      <ToastRegion />
      {FEATURE_FLAGS.analytics && !isEmbed && <Analytics />}
    </>
  );
}
