import { useState } from 'react';
import type { QueueNetwork } from '../../../lib/stochastic/queueNetwork.ts';
import { usePlayback, type Playback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed, type SeedState } from '../../core/useSeededRandom.ts';

/** Animation frames per real second at 1x; each frame advances the clock by a fixed slice. */
const STEPS_PER_SECOND = 30;

interface QueueRunOptions {
  /** Builds a fresh simulation; called again whenever `key`, the seed or a restart changes. */
  build: (seed: number) => QueueNetwork;
  key: string;
  initialSeed: number;
  /** Simulated time units shown per real second at 1x speed. */
  timePerSecond: number;
  /** Final state of the run, which enables the skip-to-end action. */
  isDone: (sim: QueueNetwork) => boolean;
}

export interface QueueRun {
  sim: QueueNetwork;
  /** Changes after every advance, so memoized summaries can depend on it. */
  version: number;
  playback: Playback;
  seed: SeedState;
}

/**
 * Drives a queue simulation in real time. The simulation object is mutable
 * and owned by this hook: it is advanced in event handlers (never during
 * rendering) and a version counter triggers the re-render.
 */
export function useQueueRun({
  build,
  key,
  initialSeed,
  timePerSecond,
  isDone,
}: QueueRunOptions): QueueRun {
  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const [state, update] = useResettableState(`${key}|${seed.seed}|${run}`, () => ({
    sim: build(seed.seed),
    version: 0,
  }));
  const slice = timePerSecond / STEPS_PER_SECOND;
  const advance = (count: number) => {
    const sim = state.sim;
    if (isDone(sim)) return;
    for (let i = 0; i < count && !isDone(sim); i += 1) sim.advanceTo(sim.clock + slice);
    update((previous) => ({ ...previous, version: previous.version + 1 }));
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: isDone(state.sim),
  });
  return { sim: state.sim, version: state.version, playback, seed };
}
