import { useCallback, useState } from 'react';
import { usePlayback, type Playback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';

/** Animation frames per second of model time progression at 1x. */
const FRAMES_PER_SECOND = 60;

export interface RunClockState {
  /** Index of the run being drawn; equals `runs` when every run has finished. */
  run: number;
  /** Model time inside the current run. */
  t: number;
}

interface RunClockOptions {
  /** Changes whenever the simulated data change, restarting the clock. */
  key: string;
  runs: number;
  horizon: number;
  /** Seconds that the first runs take at 1x. */
  secondsPerRun: number;
  /** How many runs are shown slowly before the rest go fast. */
  slowRuns?: number;
  /** Seconds that each of the remaining runs takes at 1x. */
  fastSecondsPerRun?: number;
}

export interface RunClock {
  playback: Playback;
  /** Run currently drawn, clamped to the last one when all have finished. */
  current: number;
  /** Model time shown for the current run (the horizon once all have finished). */
  t: number;
  /** Number of runs already completed. */
  completed: number;
  finished: boolean;
}

/**
 * Clock for animations that replay several independent runs of a process on
 * [0, horizon]: model time advances smoothly inside a run, then the next run
 * starts. The first runs are slow so the mechanism can be followed; later
 * runs go faster to accumulate statistics. The simulated data are computed
 * elsewhere, so skipping to the end only moves the clock.
 */
export function useRunClock({
  key,
  runs,
  horizon,
  secondsPerRun,
  slowRuns = 2,
  fastSecondsPerRun = 0.4,
}: RunClockOptions): RunClock {
  const [restart, setRestart] = useState(0);
  const [clock, update] = useResettableState<RunClockState>(`${key}|${restart}`, () => ({
    run: 0,
    t: 0,
  }));
  const advance = useCallback(
    (count: number) =>
      update((previous) => {
        let { run, t } = previous;
        for (let i = 0; i < count && run < runs; i += 1) {
          const seconds = run < slowRuns ? secondsPerRun : fastSecondsPerRun;
          t += horizon / (seconds * FRAMES_PER_SECOND);
          if (t >= horizon) {
            run += 1;
            t = run >= runs ? horizon : 0;
          }
        }
        return { run, t };
      }),
    [update, runs, horizon, secondsPerRun, slowRuns, fastSecondsPerRun],
  );
  const finished = clock.run >= runs;
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRestart((value) => value + 1),
    rate: FRAMES_PER_SECOND,
    done: finished,
  });
  return {
    playback,
    current: Math.min(clock.run, runs - 1),
    t: finished ? horizon : clock.t,
    completed: Math.min(clock.run, runs),
    finished,
  };
}
