/**
 * Pure transitions for several executions that play side by side. In the two synchronized
 * modes only a shared clock is stored and every position is derived from it, which makes
 * going backward exact. In independent mode each execution has its own position.
 */
import { clampIndex } from "@/engine/playback";

export const SYNC_MODES = [
  {
    value: "step",
    label: "Same step",
    help: "Every panel moves one step at a time. A panel that finishes early waits on its final state. One step is one explained operation, not a fixed amount of work, so the panel that finishes first is not necessarily the faster algorithm.",
  },
  {
    value: "progress",
    label: "Same progress",
    help: "All panels are at the same percentage of their own execution, so they start and finish together. Panels with more steps skip some of them.",
  },
  {
    value: "independent",
    label: "Independent",
    help: "Every panel has its own controls and speed.",
  },
] as const;
export type SyncMode = (typeof SYNC_MODES)[number]["value"];

export interface SyncState {
  readonly mode: SyncMode;
  readonly clock: number;
  readonly isPlaying: boolean;
  /** Used in independent mode only. */
  readonly lanes: readonly { readonly index: number; readonly isPlaying: boolean }[];
}

export function initialSync(mode: SyncMode, lanes: number): SyncState {
  return {
    mode,
    clock: 0,
    isPlaying: false,
    lanes: Array.from({ length: lanes }, () => ({ index: 0, isPlaying: false })),
  };
}

/** Last value of the shared clock: the longest execution decides. */
export function lastClock(lengths: readonly number[]): number {
  return Math.max(0, ...lengths.map((n) => n - 1));
}

/** Position of every execution. */
export function positions(state: SyncState, lengths: readonly number[]): number[] {
  const last = lastClock(lengths);
  return lengths.map((length, i) => {
    if (length === 0) return 0;
    if (state.mode === "independent") return clampIndex(state.lanes[i]?.index ?? 0, length);
    if (state.mode === "step") return Math.min(state.clock, length - 1);
    return last === 0 ? 0 : Math.round((state.clock / last) * (length - 1));
  });
}

export function seekClock(state: SyncState, clock: number, lengths: readonly number[]): SyncState {
  return { ...state, clock: clampIndex(clock, lastClock(lengths) + 1), isPlaying: false };
}

export function togglePlay(state: SyncState, lengths: readonly number[]): SyncState {
  const last = lastClock(lengths);
  if (state.isPlaying || last === 0) return { ...state, isPlaying: false };
  return { ...state, clock: state.clock >= last ? 0 : state.clock, isPlaying: true };
}

export function tickClock(state: SyncState, lengths: readonly number[]): SyncState {
  if (!state.isPlaying) return state;
  const last = lastClock(lengths);
  const clock = Math.min(state.clock + 1, last);
  return { ...state, clock, isPlaying: clock < last };
}

function updateLane(
  state: SyncState,
  lane: number,
  change: (lane: SyncState["lanes"][number]) => SyncState["lanes"][number],
): SyncState {
  return { ...state, lanes: state.lanes.map((l, i) => (i === lane ? change(l) : l)) };
}

export function seekLane(state: SyncState, lane: number, index: number, length: number): SyncState {
  return updateLane(state, lane, () => ({ index: clampIndex(index, length), isPlaying: false }));
}

export function toggleLane(state: SyncState, lane: number, length: number): SyncState {
  return updateLane(state, lane, (l) =>
    l.isPlaying || length <= 1
      ? { ...l, isPlaying: false }
      : { index: l.index >= length - 1 ? 0 : l.index, isPlaying: true },
  );
}

export function tickLane(state: SyncState, lane: number, length: number): SyncState {
  return updateLane(state, lane, (l) => {
    if (!l.isPlaying) return l;
    const index = clampIndex(l.index + 1, length);
    return { index, isPlaying: index < length - 1 };
  });
}

/** Changes the mode and keeps the panels as close as possible to where they are. */
export function changeMode(
  state: SyncState,
  mode: SyncMode,
  lengths: readonly number[],
): SyncState {
  const at = positions(state, lengths);
  const last = lastClock(lengths);
  const furthest = Math.max(
    0,
    ...at.map((index, i) => {
      const length = lengths[i] ?? 0;
      if (mode === "step") return index;
      return length > 1 ? Math.round((index / (length - 1)) * last) : 0;
    }),
  );
  return {
    mode,
    clock: furthest,
    isPlaying: false,
    lanes: at.map((index) => ({ index, isPlaying: false })),
  };
}
