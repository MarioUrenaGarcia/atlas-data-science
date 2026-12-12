import { useState } from 'react';
import { usePlayback, type Playback } from '../core/usePlayback.ts';
import { useResettableState } from '../core/useSeededRandom.ts';

/**
 * Playback that reveals a precomputed sequence one item at a time (one
 * realization, one time step, one stage). The sequence is final once
 * `total` items are visible, which enables the skip-to-end action.
 */
export function useReveal(
  total: number,
  rate: number,
  key: string,
  initial = 0,
): { shown: number; playback: Playback } {
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${key}|${run}`, () => initial);
  const playback = usePlayback({
    step: () => update((value) => Math.min(total, value + 1)),
    stepMany: (count) => update((value) => Math.min(total, value + count)),
    reset: () => setRun((value) => value + 1),
    rate,
    done: shown >= total,
  });
  return { shown, playback };
}
