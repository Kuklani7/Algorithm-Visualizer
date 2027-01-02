"use client";

import { useWorkspaceStore } from "@/store/workspace-store";
import { Transport } from "./transport";

export function PlaybackBar() {
  const { index, isPlaying } = useWorkspaceStore((s) => s.playback);
  const total = useWorkspaceStore((s) => s.history.length);
  const speed = useWorkspaceStore((s) => s.speed);
  const operation = useWorkspaceStore((s) => s.step?.op);
  const { play, pause, restart, seek, setSpeed } = useWorkspaceStore.getState();
  return (
    <Transport
      index={index}
      total={total}
      isPlaying={isPlaying}
      speed={speed}
      operation={operation}
      onSeek={seek}
      onToggle={isPlaying ? pause : play}
      onRestart={restart}
      onSpeed={setSpeed}
      shortcuts
    />
  );
}
