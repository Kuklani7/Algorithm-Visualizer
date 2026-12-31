"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, PanelRightClose, PanelRightOpen } from "lucide-react";
import { MotionConfig } from "motion/react";
import { PlaybackBar } from "@/components/controls/playback-bar";
import { PlaygroundToolbar } from "@/components/controls/playground-toolbar";
import { GraphCanvas } from "@/components/graph/graph-canvas";
import { IconButton } from "@/components/ui/icon-button";
import { AlgorithmSidebar } from "@/components/visualization/algorithm-sidebar";
import { StatePanel } from "@/components/visualization/state-panel";
import { StepExplanation } from "@/components/visualization/step-explanation";
import { usePlaybackTimer } from "@/hooks/use-playback-timer";
import { usePlaygroundShortcuts } from "@/hooks/use-playground-shortcuts";
import { usePlaygroundStore } from "@/store/playground-store";
import type { AlgorithmId } from "@/types/algorithm";
import { cx } from "@/utils/format";

interface PlaygroundWorkspaceProps {
  /** From the URL. Without it, the previously used algorithm is kept. */
  requestedAlgorithm: AlgorithmId | null;
}

export function PlaygroundWorkspace({ requestedAlgorithm }: PlaygroundWorkspaceProps) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isStateOpen, setStateOpen] = useState(true);
  usePlaybackTimer();
  usePlaygroundShortcuts();

  useEffect(() => {
    if (requestedAlgorithm) usePlaygroundStore.getState().setAlgorithm(requestedAlgorithm);
  }, [requestedAlgorithm]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col lg:h-dvh">
        <PlaygroundToolbar />
        <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <h1 className="sr-only">Graph algorithm playground</h1>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="h-[58svh] min-h-80 lg:h-auto lg:min-h-0 lg:flex-1">
              <GraphCanvas />
            </div>
            <section aria-label="Execution" className="border-t bg-surface">
              <div className="flex items-start">
                <div className="min-w-0 flex-1">
                  <PlaybackBar />
                </div>
                <div className="flex py-1.5 pr-2">
                  <IconButton
                    icon={isStateOpen ? ChevronDown : ChevronUp}
                    label={isStateOpen ? "Hide execution state" : "Show execution state"}
                    aria-expanded={isStateOpen}
                    onClick={() => setStateOpen(!isStateOpen)}
                    tooltip={{ align: "end" }}
                  />
                  <IconButton
                    icon={isSidebarOpen ? PanelRightClose : PanelRightOpen}
                    label={isSidebarOpen ? "Hide algorithm panel" : "Show algorithm panel"}
                    aria-expanded={isSidebarOpen}
                    onClick={() => setSidebarOpen(!isSidebarOpen)}
                    tooltip={{ align: "end" }}
                  />
                </div>
              </div>
              {/* Keeps the explanation next to the controls whenever the sidebar is not beside them. */}
              <div className={cx("border-t px-4 py-2", isSidebarOpen && "lg:hidden")}>
                <StepExplanation />
              </div>
              {isStateOpen && (
                <div className="border-t">
                  <StatePanel />
                </div>
              )}
            </section>
          </div>
          {isSidebarOpen && (
            <aside
              aria-label="Algorithm"
              className="border-t bg-surface lg:w-90 lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-l"
            >
              <AlgorithmSidebar />
            </aside>
          )}
        </main>
      </div>
    </MotionConfig>
  );
}
