"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { MotionConfig } from "motion/react";
import { getEntry } from "@/algorithms/catalog";
import { PlaybackBar } from "@/components/controls/playback-bar";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { usePlaybackTimer } from "@/hooks/use-playback-timer";
import { recordVisit } from "@/hooks/use-stored-ids";
import { useWorkspaceShortcuts } from "@/hooks/use-workspace-shortcuts";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";
import { cx } from "@/utils/format";
import { AlgorithmPanel } from "./algorithm-panel";
import { InputPanel } from "./input-panel";
import { IssueBanner } from "./issue-banner";
import { Stage } from "./stage";
import { StatePanel } from "./state-panel";
import { StepExplanation } from "./step-explanation";

interface WorkspaceProps {
  algorithmId: AlgorithmId;
  /** Called when the user picks a suggested algorithm. */
  onOpen: (id: AlgorithmId) => void;
  showLink?: boolean;
  className?: string;
}

/** Input on the left, visualization and playback in the middle, explanation on the right. */
export function Workspace({ algorithmId, onOpen, showLink = false, className }: WorkspaceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isInputOpen, setInputOpen] = useState(true);
  const [isPanelOpen, setPanelOpen] = useState(true);
  const [isStateOpen, setStateOpen] = useState(true);
  const [isFullscreen, setFullscreen] = useState(false);
  const isReady = useWorkspaceStore((s) => s.algorithmId === algorithmId);
  const loadFailed = useWorkspaceStore((s) => s.loadFailed);
  usePlaybackTimer();
  useWorkspaceShortcuts(rootRef);

  useEffect(() => {
    void useWorkspaceStore.getState().open(algorithmId);
    recordVisit(algorithmId);
  }, [algorithmId]);

  // The browser can leave fullscreen on its own, for example with Escape.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleFullscreen = () => {
    if (isFullscreen) {
      setFullscreen(false);
      if (document.fullscreenElement) void document.exitFullscreen();
      return;
    }
    setFullscreen(true);
    // Where the Fullscreen API is missing or refused, filling the window still works.
    rootRef.current?.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        data-workspace={isReady ? algorithmId : "loading"}
        className={cx(
          "flex flex-col bg-bg lg:flex-row",
          isFullscreen ? "fixed inset-0 z-50 overflow-y-auto lg:overflow-hidden" : className,
        )}
      >
        {isInputOpen && isReady && !isFullscreen && (
          <aside
            aria-label="Input"
            className="order-2 border-t bg-surface lg:order-none lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-r"
          >
            <InputPanel />
          </aside>
        )}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {isReady ? (
            <>
              <IssueBanner onOpen={onOpen} />
              <div className="h-[58svh] min-h-80 lg:h-auto lg:min-h-0 lg:flex-1">
                <Stage key={algorithmId} />
              </div>
            </>
          ) : (
            <div
              role="status"
              className="flex h-[58svh] min-h-80 flex-col items-center justify-center gap-3 text-sm text-muted lg:h-auto lg:flex-1"
            >
              {loadFailed ? (
                <>
                  <p>{getEntry(algorithmId).name} could not be loaded. Check your connection.</p>
                  <Button onClick={() => void useWorkspaceStore.getState().open(algorithmId)}>
                    Try again
                  </Button>
                </>
              ) : (
                <p>Loading {getEntry(algorithmId).name}…</p>
              )}
            </div>
          )}
          <section aria-label="Execution" className="border-t bg-surface">
            <div className="flex items-start">
              <div className="min-w-0 flex-1">
                <PlaybackBar />
              </div>
              {/* On phones the panels are stacked below, and there is no room for their toggles. */}
              <div className="flex py-1.5 pr-2">
                {!isFullscreen && (
                  <IconButton
                    icon={isInputOpen ? PanelLeftClose : PanelLeftOpen}
                    label={isInputOpen ? "Hide input panel" : "Show input panel"}
                    className="max-sm:hidden"
                    aria-expanded={isInputOpen}
                    onClick={() => setInputOpen(!isInputOpen)}
                    tooltip={{ align: "end" }}
                  />
                )}
                <IconButton
                  icon={isStateOpen ? ChevronDown : ChevronUp}
                  label={isStateOpen ? "Hide execution state" : "Show execution state"}
                  aria-expanded={isStateOpen}
                  onClick={() => setStateOpen(!isStateOpen)}
                  tooltip={{ align: "end" }}
                />
                <IconButton
                  icon={isPanelOpen ? PanelRightClose : PanelRightOpen}
                  label={isPanelOpen ? "Hide algorithm panel" : "Show algorithm panel"}
                  className="max-sm:hidden"
                  aria-expanded={isPanelOpen}
                  onClick={() => setPanelOpen(!isPanelOpen)}
                  tooltip={{ align: "end" }}
                />
                <IconButton
                  icon={isFullscreen ? Minimize2 : Maximize2}
                  label={isFullscreen ? "Leave fullscreen" : "Fullscreen"}
                  onClick={toggleFullscreen}
                  tooltip={{ align: "end" }}
                />
              </div>
            </div>
            {/* Keeps the explanation next to the controls whenever the panel is not beside them. */}
            <div className={cx("border-t px-4 py-2", isPanelOpen && "lg:hidden")}>
              <StepExplanation />
            </div>
            {isStateOpen && isReady && (
              <div className="max-h-52 overflow-y-auto border-t">
                <StatePanel />
              </div>
            )}
          </section>
        </div>
        {isPanelOpen && (
          <aside
            aria-label="Algorithm"
            className="order-3 border-t bg-surface lg:order-none lg:w-84 lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-l"
          >
            <AlgorithmPanel entry={getEntry(algorithmId)} showLink={showLink} />
          </aside>
        )}
      </div>
    </MotionConfig>
  );
}
