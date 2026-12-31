/** Pure playback transitions. The only timer lives in `usePlaybackTimer`. */
export interface PlaybackState {
  readonly index: number;
  readonly isPlaying: boolean;
}

export const PLAYBACK_SPEEDS = [0.25, 0.5, 1, 2, 4] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

const BASE_STEP_MS = 900;

export const INITIAL_PLAYBACK: PlaybackState = { index: 0, isPlaying: false };

export function stepDuration(speed: PlaybackSpeed): number {
  return BASE_STEP_MS / speed;
}

export function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(Math.trunc(index), length - 1));
}

/** Moves to a step and stops automatic playback. */
export function seek(index: number, length: number): PlaybackState {
  return { index: clampIndex(index, length), isPlaying: false };
}

/** Starts playback, beginning again if the execution had already finished. */
export function play(state: PlaybackState, length: number): PlaybackState {
  if (length <= 1) return { index: 0, isPlaying: false };
  return { index: state.index >= length - 1 ? 0 : state.index, isPlaying: true };
}

export function pause(state: PlaybackState): PlaybackState {
  return { ...state, isPlaying: false };
}

/** Starts again from the first step. */
export function restart(length: number): PlaybackState {
  return play(INITIAL_PLAYBACK, length);
}

/** Automatic advance; stops itself on the last step. */
export function tick(state: PlaybackState, length: number): PlaybackState {
  if (!state.isPlaying) return state;
  const index = clampIndex(state.index + 1, length);
  return { index, isPlaying: index < length - 1 };
}
