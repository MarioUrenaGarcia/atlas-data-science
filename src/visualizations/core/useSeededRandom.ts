import { useCallback, useRef, useState } from 'react';
import { Random, randomSeed, type RandomSnapshot } from '../../lib/random/index.ts';

export interface SeedState {
  seed: number;
  initialSeed: number;
  setSeed: (seed: number) => void;
  newSeed: () => void;
  resetSeed: () => void;
}

export function useSeed(initialSeed: number): SeedState {
  const [seed, setSeedValue] = useState(initialSeed);
  const setSeed = useCallback((value: number) => {
    if (Number.isFinite(value)) setSeedValue(Math.abs(Math.trunc(value)) >>> 0);
  }, []);
  return {
    seed,
    initialSeed,
    setSeed,
    newSeed: () => setSeedValue(randomSeed()),
    resetSeed: () => setSeedValue(initialSeed),
  };
}

/**
 * Returns a getter for the simulation's random generator. A new generator is
 * created whenever `runKey` changes (new parameters, a new seed or a restart),
 * so the same key and seed always replay the same sequence. The getter is
 * meant for event handlers and animation callbacks, never for rendering.
 */
export function useRandomSource(seed: number, runKey: string): () => Random {
  const ref = useRef<{ key: string; generator: Random } | null>(null);
  return useCallback(() => {
    const key = `${seed}|${runKey}`;
    if (!ref.current || ref.current.key !== key) ref.current = { key, generator: new Random(seed) };
    return ref.current.generator;
  }, [seed, runKey]);
}

/**
 * State that resets to `create()` whenever `key` changes. The reset happens
 * during rendering, the pattern React recommends over effects for derived
 * resets, so the stale state is never painted.
 */
export function useResettableState<T>(
  key: string,
  create: () => T,
): [T, (update: (previous: T) => T) => void] {
  const [state, setState] = useState(() => ({ key, value: create() }));
  let current = state;
  if (state.key !== key) {
    current = { key, value: create() };
    setState(current);
  }
  const update = useCallback(
    (updater: (previous: T) => T) => {
      setState((previous) =>
        previous.key === key ? { key, value: updater(previous.value) } : previous,
      );
    },
    [key],
  );
  return [current.value, update];
}

/** Simulation state together with the generator that produces its next draws. */
export interface RandomEntry<T> {
  key: string;
  value: T;
  random: RandomSnapshot;
}

export function createRandomEntry<T>(
  key: string,
  seed: number,
  create: (random: Random) => T,
): RandomEntry<T> {
  const random = new Random(seed);
  const value = create(random);
  return { key, value, random: random.snapshot() };
}

/**
 * Applies an update that draws random numbers. The generator is rebuilt from
 * the snapshot stored with the previous state and its new snapshot is stored
 * with the result, so the update is a pure function of the previous entry:
 * running it twice, as React does in development, gives the same result, and
 * updates queued in the same frame continue the sequence one after another.
 */
export function applyRandomUpdate<T>(
  previous: RandomEntry<T>,
  key: string,
  updater: (previous: T, random: Random) => T,
): RandomEntry<T> {
  if (previous.key !== key) return previous;
  const random = Random.fromSnapshot(previous.random);
  const value = updater(previous.value, random);
  return { key, value, random: random.snapshot() };
}

/**
 * Resettable simulation state whose random draws come from a generator kept
 * inside the state. Use it instead of drawing from useRandomSource inside a
 * state updater: updaters must be pure, and a shared generator advanced
 * inside one gives different numbers when React runs it twice.
 */
export function useRandomState<T>(
  key: string,
  seed: number,
  create: (random: Random) => T,
): [T, (updater: (previous: T, random: Random) => T) => void] {
  const fullKey = `${key}|${seed}`;
  const [state, setState] = useState(() => createRandomEntry(fullKey, seed, create));
  let current = state;
  if (state.key !== fullKey) {
    current = createRandomEntry(fullKey, seed, create);
    setState(current);
  }
  const update = useCallback(
    (updater: (previous: T, random: Random) => T) => {
      setState((previous) => applyRandomUpdate(previous, fullKey, updater));
    },
    [fullKey],
  );
  return [current.value, update];
}
