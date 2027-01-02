"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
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
import { useFullscreen } from "@/hooks/use-fullscreen";
import { usePlaybackTimer } from "@/hooks/use-playback-timer";
import { recordVisit } from "@/hooks/use-stored-ids";
import { useWorkspaceShortcuts } from "@/hooks/use-workspace-shortcuts";
import { startAutosave } from "@/store/file-store";
import { useSettings } from "@/store/settings-store";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";
import { logActivity } from "@/learning/activity";
import { cx } from "@/utils/format";
import { AlgorithmPanel } from "./algorithm-panel";
import { InputPanel } from "./input-panel";
import { IssueBanner } from "./issue-banner";
import { Stage } from "./stage";
import { StatePanel } from "./state-panel";
import { StepExplanation } from "./step-explanation";
import { WorkspaceActions } from "./workspace-actions";

const Presentation = dynamic(() => import("./presentation").then((m) => m.Presentation));

let appliedSpeed = 1;

interface WorkspaceProps {
  algorithmId: AlgorithmId;
  /** Called when the user picks a suggested algorithm. */
  onOpen: (id: AlgorithmId) => void;
  showLink?: boolean;
  /** Starts in presentation mode. */
  startPresenting?: boolean;
  className?: string;
}

/** Input on the left, visualization and playback in the middle, explanation on the right. */
export function Workspace({
  algorithmId,
  onOpen,
  showLink = false,
  startPresenting = false,
  className,
}: WorkspaceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const settings = useSettings();
  // Until someone uses a toggle, the settings decide which panels are open.
  const [inputChoice, setInputOpen] = useState<boolean | null>(null);
  const [panelChoice, setPanelOpen] = useState<boolean | null>(null);
  const [stateChoice, setStateOpen] = useState<boolean | null>(null);
  const isInputOpen = inputChoice ?? settings.layout === "full";
  const isPanelOpen = panelChoice ?? settings.layout === "full";
  const isStateOpen = stateChoice ?? settings.variables;
  const [isPresenting, setPresenting] = useState(startPresenting);
  const { isFullscreen, toggleFullscreen } = useFullscreen(rootRef);
  const isFilling = isFullscreen || isPresenting;
  const isReady = useWorkspaceStore((s) => s.algorithmId === algorithmId);
  const loadFailed = useWorkspaceStore((s) => s.loadFailed);
  usePlaybackTimer();
  useWorkspaceShortcuts(rootRef);

  useEffect(() => {
    void useWorkspaceStore.getState().open(algorithmId);
    recordVisit(algorithmId);
  }, [algorithmId]);
  useEffect(() => startAutosave(), []);
  // The preferred speed is only a start: it is applied again when it changes, not on every visit.
  useEffect(() => {
    if (appliedSpeed === settings.speed) return;
    appliedSpeed = settings.speed;
    useWorkspaceStore.getState().setSpeed(settings.speed);
  }, [settings.speed]);

  // Following an execution to its end counts for the learning paths.
  const isAtEnd = useWorkspaceStore(
    (s) =>
      s.algorithmId === algorithmId &&
      s.history.length > 1 &&
      s.playback.index === s.history.length - 1,
  );
  useEffect(() => {
    if (isAtEnd)
      logActivity({ kind: "execution", subject: algorithmId }, `execution-${algorithmId}`);
  }, [isAtEnd, algorithmId]);

  const present = () => {
    setPresenting(true);
    if (!isFullscreen) toggleFullscreen();
  };
  const stopPresenting = () => {
    setPresenting(false);
    if (isFullscreen) toggleFullscreen();
  };

  return (
    <MotionConfig reducedMotion={settings.motion === "reduced" ? "always" : "user"}>
      <div
        ref={rootRef}
        data-workspace={isReady ? algorithmId : "loading"}
        className={cx(
          "flex flex-col bg-bg lg:flex-row",
          isFilling ? "fixed inset-0 z-50 overflow-y-auto lg:overflow-hidden" : className,
        )}
      >
        {isPresenting && isReady ? (
          <Presentation entry={getEntry(algorithmId)} onClose={stopPresenting} />
        ) : (
          <>
            {/* The panels take their place before the algorithm is loaded, so that nothing jumps. */}
            {isInputOpen && !isFullscreen && (
              <aside
                aria-label="Input"
                className={cx(
                  "order-2 border-t bg-surface lg:order-none lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-r",
                  !isReady && "max-lg:min-h-96",
                )}
              >
                {isReady && <InputPanel />}
              </aside>
            )}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {!isFullscreen &&
                (isReady ? (
                  <WorkspaceActions algorithmId={algorithmId} onPresent={present} />
                ) : (
                  <div className="h-10 shrink-0 border-b bg-surface" />
                ))}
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
                      <p>
                        {getEntry(algorithmId).name} could not be loaded. Check your connection.
                      </p>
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
                {isStateOpen && (
                  <div className={cx("max-h-52 overflow-y-auto border-t", !isReady && "h-52")}>
                    {isReady && <StatePanel />}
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
          </>
        )}
      </div>
    </MotionConfig>
  );
}
