"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { MotionConfig } from "motion/react";
import { getEntry } from "@/algorithms/catalog";
import { PlaybackBar } from "@/components/controls/playback-bar";
import { LogoMark } from "@/components/ui/logo";
import { Stage } from "@/components/workspace/stage";
import { StepExplanation } from "@/components/workspace/step-explanation";
import { usePlaybackTimer } from "@/hooks/use-playback-timer";
import { useWorkspaceShortcuts } from "@/hooks/use-workspace-shortcuts";
import { decodeSession, sessionInHash, sessionLink } from "@/session/codec";
import { currentSession, openSession } from "@/store/playground-session";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";

/**
 * One visualization for other websites. It reads the address only: nothing that is saved in
 * this browser can appear here.
 */
export function EmbedView({ algorithm }: { algorithm: AlgorithmId }) {
  const ref = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [hasText, setHasText] = useState(true);
  const isReady = useWorkspaceStore((s) => s.algorithmId === algorithm);
  const loadFailed = useWorkspaceStore((s) => s.loadFailed);
  usePlaybackTimer();
  useWorkspaceShortcuts(ref);

  useEffect(() => {
    const options = new URLSearchParams(window.location.search);
    const theme = options.get("theme");
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.fixedTheme = theme;
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
    const open = async () => {
      setHasText(options.get("explanation") !== "off");
      const encoded = sessionInHash(window.location.hash);
      try {
        const session = encoded ? await decodeSession(encoded) : null;
        if (session?.kind === "playground" && session.algorithm === algorithm) {
          await openSession(session);
          return;
        }
        if (session) setProblem("This link belongs to another algorithm.");
      } catch (error) {
        setProblem(error instanceof Error ? error.message : "The input could not be opened.");
      }
      await useWorkspaceStore.getState().open(algorithm);
      useWorkspaceStore.getState().seek(Number(options.get("step") ?? 1) - 1 || 0);
    };
    void open();
  }, [algorithm]);

  const openInApp = async () => {
    const session = currentSession();
    const { origin } = window.location;
    window.open(
      session ? await sessionLink(session, origin) : `${origin}/playground?algorithm=${algorithm}`,
      "_blank",
      "noopener",
    );
  };
  return (
    <MotionConfig reducedMotion="user">
      <main
        id="content"
        ref={ref}
        data-embed={isReady ? algorithm : "loading"}
        className="flex h-dvh min-h-96 flex-col bg-bg"
      >
        <header className="flex items-center gap-3 border-b bg-surface px-3 py-1.5">
          <h1 className="min-w-0 flex-1 truncate font-semibold">{getEntry(algorithm).name}</h1>
          <button
            type="button"
            onClick={() => void openInApp()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-secondary hover:bg-raised"
          >
            Open in AlgoScope
            <ExternalLink className="size-4" aria-hidden="true" />
          </button>
          <span className="max-sm:hidden" aria-hidden="true">
            <LogoMark className="size-6" />
          </span>
        </header>
        {problem && (
          <p role="alert" className="border-b bg-raised px-3 py-1.5 text-sm">
            {problem} The example input is shown instead.
          </p>
        )}
        <div className="min-h-0 flex-1">
          {isReady ? (
            <Stage />
          ) : (
            <p role="status" className="p-6 text-center text-sm text-muted">
              {loadFailed
                ? "The visualization could not be loaded. Reload to try again."
                : "Loading…"}
            </p>
          )}
        </div>
        <section aria-label="Execution" className="border-t bg-surface">
          <PlaybackBar />
          {hasText && (
            <div className="border-t px-4 py-2">
              <StepExplanation />
            </div>
          )}
        </section>
      </main>
    </MotionConfig>
  );
}
