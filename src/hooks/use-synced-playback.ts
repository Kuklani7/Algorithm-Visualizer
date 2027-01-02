import { useEffect, useState } from "react";
import * as sync from "@/compare/sync";
import { stepDuration, type PlaybackSpeed } from "@/engine/playback";

interface Playback {
  readonly source: object;
  readonly state: sync.SyncState;
}

/**
 * Plays several executions together. There is at most one timer for the shared clock. In
 * independent mode every panel runs its own through `useLaneTimer`.
 * `source` identifies the executions: when it changes, playback starts over and stops.
 * `start` is the position at the first render.
 */
export function useSyncedPlayback(source: object, lengths: readonly number[], start = 0) {
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [playback, setPlayback] = useState<Playback>(() => ({
    source,
    state: sync.seekClock(sync.initialSync("step", lengths.length), start, lengths),
  }));
  let { state } = playback;
  if (playback.source !== source) {
    state = sync.initialSync(state.mode, lengths.length);
    setPlayback({ source, state });
  }

  const update = (change: (state: sync.SyncState) => sync.SyncState) =>
    setPlayback((p) => (p.source === source ? { source, state: change(p.state) } : p));

  const { isPlaying, clock } = state;
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      setPlayback((p) =>
        p.source === source ? { source, state: sync.tickClock(p.state, lengths) } : p,
      );
    }, stepDuration(speed));
    return () => clearTimeout(timer);
  }, [isPlaying, clock, speed, source, lengths]);

  return {
    state,
    speed,
    setSpeed,
    positions: sync.positions(state, lengths),
    last: sync.lastClock(lengths),
    setMode: (mode: sync.SyncMode) => update((s) => sync.changeMode(s, mode, lengths)),
    seek: (at: number) => update((s) => sync.seekClock(s, at, lengths)),
    toggle: () => update((s) => sync.togglePlay(s, lengths)),
    restart: () => update((s) => sync.togglePlay(sync.seekClock(s, 0, lengths), lengths)),
    lane: (i: number) => {
      const length = lengths[i] ?? 0;
      return {
        isPlaying: state.lanes[i]?.isPlaying ?? false,
        seek: (index: number) => update((s) => sync.seekLane(s, i, index, length)),
        toggle: () => update((s) => sync.toggleLane(s, i, length)),
        restart: () => update((s) => sync.toggleLane(sync.seekLane(s, i, 0, length), i, length)),
        tick: () => update((s) => sync.tickLane(s, i, length)),
      };
    },
  };
}
export type SyncedPlayback = ReturnType<typeof useSyncedPlayback>;

/** Timer of one panel in independent mode. */
export function useLaneTimer(playback: SyncedPlayback, lane: number, speed: PlaybackSpeed): void {
  const { isPlaying, tick } = playback.lane(lane);
  const index = playback.positions[lane];
  const isActive = isPlaying && playback.state.mode === "independent";
  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(tick, stepDuration(speed));
    return () => clearTimeout(timer);
    // `tick` changes with every render and must not restart a running timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, index, speed]);
}
