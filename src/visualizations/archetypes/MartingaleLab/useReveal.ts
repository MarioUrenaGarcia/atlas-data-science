import type { Playback } from '../../core/usePlayback.ts';
import { useReveal as useSharedReveal } from '../../shared/useReveal.ts';

/** Seconds a full reveal takes at 1x, so long horizons do not drag on. */
const TARGET_SECONDS = 8;
const MIN_RATE = 12;

/**
 * Reveals precomputed paths one time step at a time, starting with the first
 * point. The state depends only on how many points are shown, so the playback
 * is a step timeline that can go back, jump to any time or skip to the end.
 */
export function useReveal(
  resetKey: string,
  total: number,
): { revealed: number; playback: Playback } {
  const { shown, playback } = useSharedReveal(
    total,
    Math.max(MIN_RATE, total / TARGET_SECONDS),
    resetKey,
    Math.min(1, total),
  );
  return { revealed: shown, playback };
}
