import { useCallback, useState } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { usePlayback, type Playback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';

interface Options<T> {
  /** Changes whenever the simulation settings change, resetting the history. */
  key: string;
  seed: number;
  repetitions: number;
  simulate: (random: Random) => T;
  /** Values recorded for every replicate, such as estimates under several analyses. */
  measure: (data: T) => number[];
  /** Replicates per second once the first one has been shown. */
  rate?: number;
}

interface RepeatedTrials<T> {
  current: T;
  /** One array per measured quantity, with a value per replicate. */
  series: number[][];
  count: number;
  playback: Playback;
}

const FIRST_PAUSE_RATE = 0.7;
const DEFAULT_RATE = 12;

/**
 * Repeats a simulated study many times. The first replicate stays on screen
 * briefly so it can be read; later replicates accumulate quickly. Each
 * replicate has its own generator derived from its index, which keeps state
 * updates pure and runs reproducible for a given seed.
 */
export function useRepeatedTrials<T>({
  key,
  seed,
  repetitions,
  simulate,
  measure,
  rate = DEFAULT_RATE,
}: Options<T>): RepeatedTrials<T> {
  const [run, setRun] = useState(0);
  const generator = useCallback(
    (index: number) => new Random((seed * 7919 + index * 104729 + run * 31) >>> 0),
    [seed, run],
  );
  const [state, update] = useResettableState(`${key}|${seed}|${run}`, () => {
    const current = simulate(generator(0));
    return { current, series: measure(current).map((v) => [v]), count: 1 };
  });
  const stepMany = useCallback(
    (count: number) =>
      update((previous) => {
        let next = previous;
        for (let i = 0; i < count && next.count < repetitions; i += 1) {
          const current = simulate(generator(next.count));
          const values = measure(current);
          next = {
            current,
            series: values.map((v, j) => [...(next.series[j] ?? []), v]),
            count: next.count + 1,
          };
        }
        return next;
      }),
    [update, repetitions, simulate, measure, generator],
  );
  const playback = usePlayback({
    step: () => stepMany(1),
    stepMany,
    reset: () => setRun((v) => v + 1),
    rate: state.count < 2 ? FIRST_PAUSE_RATE : rate,
    done: state.count >= repetitions,
  });
  return { current: state.current, series: state.series, count: state.count, playback };
}

export function averageOf(values: readonly number[]): number {
  return values.length === 0 ? Number.NaN : values.reduce((a, b) => a + b, 0) / values.length;
}

export function sdOf(values: readonly number[]): number {
  const m = averageOf(values);
  return values.length < 2
    ? Number.NaN
    : Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / (values.length - 1));
}

const PILOT_RUNS = 80;

/**
 * Histogram window from a pilot run with its own generator, padded and
 * including reference values, so the axis stays fixed while replicates accumulate.
 */
export function pilotDomain<T>(
  seed: number,
  simulate: (random: Random) => T,
  measure: (data: T) => number[],
  include: readonly number[],
): [number, number] {
  const random = new Random(seed + 101);
  const values: number[] = [...include];
  for (let i = 0; i < PILOT_RUNS; i += 1)
    values.push(...measure(simulate(random)).filter(Number.isFinite));
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo) * 0.2 || 1;
  return [lo - pad, hi + pad];
}
