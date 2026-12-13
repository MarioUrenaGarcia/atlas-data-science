import type { Playback } from '../core/usePlayback.ts';
import { useStepTimeline } from '../core/useStepTimeline.ts';

/**
 * Playback that reveals a precomputed sequence one item at a time (one
 * realization, one time step, one stage). Because the visible state depends
 * only on how many items are shown, the playback is a step timeline: the
 * reader can go back, drag to any item or jump to the end, and every position
 * shows exactly what playing forward would reach.
 */
export function useReveal(
  total: number,
  rate: number,
  key: string,
  initial = 0,
): { shown: number; playback: Playback } {
  const { index, playback } = useStepTimeline({
    count: Math.max(0, total - initial),
    rate,
    resetKey: key,
  });
  return { shown: initial + index, playback };
}
