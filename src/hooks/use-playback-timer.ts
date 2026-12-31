import { useEffect } from "react";
import { stepDuration } from "@/engine/playback";
import { usePlaygroundStore } from "@/store/playground-store";

/**
 * The application's only playback timer. Each step schedules one timeout and the effect
 * cleanup cancels it, so pausing, seeking or editing can never leave a second one running.
 */
export function usePlaybackTimer(): void {
  const { index, isPlaying } = usePlaygroundStore((s) => s.playback);
  const speed = usePlaygroundStore((s) => s.speed);
  const tick = usePlaygroundStore((s) => s.tick);
  const pause = usePlaygroundStore((s) => s.pause);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(tick, stepDuration(speed));
    return () => clearTimeout(timer);
  }, [index, isPlaying, speed, tick]);

  // Leaving the playground stops playback.
  useEffect(() => pause, [pause]);
}
