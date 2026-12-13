import { useCallback } from 'react';
import { useResettableState } from './useSeededRandom.ts';
import { usePlayback, type Playback } from './usePlayback.ts';

interface StepTimelineOptions {
  /** Index of the final state; the states go from 0 to count. */
  count: number;
  /** Optional name of each state, indexed like the states (count + 1 entries). */
  labels?: readonly string[];
  /** Steps per second at 1x speed. */
  rate: number;
  /** When it changes (parameters, seed, restart), the timeline returns to step 0. */
  resetKey: string;
  autoplay?: boolean;
  /**
   * Opens on the final state instead of step 0, for figures whose caption
   * describes where the process ends; restarting still goes back to step 0.
   */
  startAtEnd?: boolean;
}

export function clampStep(index: number, count: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.min(Math.max(0, Math.round(index)), Math.max(0, count));
}

export type StepAction =
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'first' }
  | { type: 'last' }
  | { type: 'goTo'; index: number };

/** Index reached from `index` by an action, always within the states 0 to count. */
export function stepAction(index: number, action: StepAction, count: number): number {
  switch (action.type) {
    case 'next':
      return clampStep(index + 1, count);
    case 'back':
      return clampStep(index - 1, count);
    case 'first':
      return 0;
    case 'last':
      return clampStep(count, count);
    case 'goTo':
      return clampStep(action.index, count);
  }
}

/**
 * Playback for animations whose state is a pure function of the step index
 * and the seed. Only the index is stored, so going back one step or jumping to
 * any step gives exactly the state that playing forward reaches; skipping to
 * the end is a jump, with no simulation to run in between.
 */
export function useStepTimeline({
  count,
  labels,
  rate,
  resetKey,
  autoplay = true,
  startAtEnd = false,
}: StepTimelineOptions): { index: number; playback: Playback } {
  const last = Math.max(0, count);
  const [stored, setIndex] = useResettableState(resetKey, () => (startAtEnd ? last : 0));
  // The count can shrink when a parameter changes while the key stays the same.
  const index = clampStep(stored, last);
  const done = index >= last;

  const base = usePlayback({
    step: () => setIndex((value) => stepAction(value, { type: 'next' }, last)),
    reset: () => setIndex(() => 0),
    rate,
    done,
    // The length is known, so the generic step bar needs no search.
    steps: last,
    autoplay,
  });
  const { pause } = base;
  const goTo = useCallback(
    (target: number) => {
      pause();
      setIndex(() => clampStep(target, last));
    },
    [pause, setIndex, last],
  );

  return {
    index,
    playback: {
      ...base,
      skipToEnd: () => goTo(last),
      skipping: false,
      timeline: {
        index,
        count: last,
        labels,
        goTo,
        stepBack: () => goTo(index - 1),
      },
    },
  };
}
