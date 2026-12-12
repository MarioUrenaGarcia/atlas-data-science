import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { queueSkipSteps, SKIP_CHUNK } from './skipToEnd.ts';
import { useReducedMotion } from './useReducedMotion.ts';

export const SPEEDS = [0.25, 0.5, 1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

/** Upper bound of steps per frame so very fast settings never freeze the page. */
const MAX_STEPS_PER_FRAME = 200;
/**
 * While skipping to the end, each frame queues at most this fraction of the
 * steps taken so far (plus one). The end is only observed after a render, so
 * growing geometrically keeps the overshoot past the final step small and the
 * position of the end on the step bar accurate.
 */
const SKIP_GROWTH = 1 / 8;
/** Longest replay allowed when jumping back, so a long-running loop never freezes the page. */
const MAX_REPLAY_STEPS = 200_000;
/**
 * Finding the final step of an animation that does not declare it: beyond this
 * many steps, or after this much time, the bar falls back to growing as the
 * animation advances.
 */
const DISCOVERY_MAX_STEPS = 20_000;
const DISCOVERY_BUDGET_MS = 1500;
/**
 * The search yields to the browser between slices, so it never blocks the
 * page for long: a slice ends after this many passes (React allows about fifty
 * synchronous re-renders in a row from layout effects) or this much time.
 */
const DISCOVERY_PASSES_PER_SLICE = 45;
const DISCOVERY_SLICE_MS = 40;

/**
 * State of the search for the final step. Each pass needs a render, because
 * `done` is computed from the rendered state: the search doubles the steps
 * until the end shows up, then halves the interval with a reset and a replay
 * per probe (two renders, so the replay applies to the fresh state), and ends
 * with a reset to step 0.
 */
type Discovery =
  | { phase: 'grow'; before: number }
  | { phase: 'replay'; low: number; high: number; probe: number }
  | { phase: 'probe'; low: number; high: number; probe: number }
  | { phase: 'finish'; end: number | null };

interface PlaybackOptions {
  /** Advances the simulation by one step. */
  step: () => void;
  /** Advances by several steps at once when that is cheaper than repeated calls. */
  stepMany?: (count: number) => void;
  /** Restores the initial state of the simulation. */
  reset: () => void;
  /** Steps per second at 1x speed. */
  rate: number;
  /**
   * When true, playback stops automatically. Animations that pass this flag
   * have a final state and get the skip-to-end action; endless loops omit it.
   */
  done?: boolean;
  /**
   * Index of the final step when the animation knows it in advance. Without
   * it, a finite animation finds its final step before it is first painted.
   */
  steps?: number;
  autoplay?: boolean;
}

/**
 * Lets any step be reached directly: backwards, to the start or to the end.
 */
export interface PlaybackTimeline {
  index: number;
  /** Index of the final state. */
  count: number;
  /** Name of each state, when the animation declares them. */
  labels?: readonly string[];
  goTo: (index: number) => void;
  stepBack: () => void;
}

export interface Playback {
  playing: boolean;
  speed: Speed;
  done: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  stepOnce: () => void;
  restart: () => void;
  /** Runs the simulation to its final state; null for animations without one. */
  skipToEnd: (() => void) | null;
  /** True while a skip to the end is in progress. */
  skipping: boolean;
  /** True while the final step is being found; the drawing is hidden meanwhile. */
  preparing: boolean;
  setSpeed: (speed: Speed) => void;
  /** Called by the frame loop with the simulated seconds since the last frame. */
  advance: (seconds: number) => void;
  timeline?: PlaybackTimeline;
  /**
   * Returns the step counter to zero when the simulation restarted on its own
   * (a parameter or the seed changed), so the step bar matches the drawing.
   */
  resetTimeline?: () => void;
}

/**
 * Converts continuous time into discrete simulation steps. Playback starts
 * paused when the user prefers reduced motion.
 *
 * Every animation gets a step bar: the steps taken since the last reset are
 * counted, and an earlier state is reached again by resetting and replaying
 * that many steps. The simulations draw from a seeded generator, so the replay
 * reproduces the state that was shown before.
 */
export function usePlayback({
  step,
  stepMany,
  reset,
  rate,
  done: doneOption,
  steps,
  autoplay = true,
}: PlaybackOptions): Playback {
  const finite = doneOption !== undefined;
  const done = doneOption ?? false;
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(autoplay && !reducedMotion);
  const [speed, setSpeed] = useState<Speed>(1);
  const [skipping, setSkipping] = useState(false);
  const carry = useRef(0);

  const position = useRef(0);
  const [shown, setShown] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [endAt, setEndAt] = useState<number | null>(null);
  const pendingReplay = useRef<number | null>(null);
  const [replayToken, setReplayToken] = useState(0);

  const discovery = useRef<Discovery | null>(null);
  const discoveryStart = useRef(0);
  const discoveryPasses = useRef(0);
  const sliceStart = useRef(0);
  const [discoveryToken, setDiscoveryToken] = useState(0);
  const handledToken = useRef(-1);
  const discoveryFrame = useRef<number | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [discoveryFailed, setDiscoveryFailed] = useState(false);

  const sync = useCallback(() => {
    const value = position.current;
    setShown(value);
    setFurthest((previous) => Math.max(previous, value));
  }, []);

  const run = useCallback(
    (count: number) => {
      const total = Math.max(0, Math.floor(count));
      let left = total;
      while (left > 0) {
        const chunk = Math.min(SKIP_CHUNK, left);
        if (stepMany) stepMany(chunk);
        else for (let i = 0; i < chunk; i += 1) step();
        left -= chunk;
      }
      position.current += total;
    },
    [step, stepMany],
  );

  const advance = useCallback(
    (seconds: number) => {
      if (preparing) return;
      if (done) {
        setPlaying(false);
        setSkipping(false);
        return;
      }
      if (skipping) {
        // Fast-forward: ignore elapsed time and queue a growing batch of steps.
        position.current += queueSkipSteps({
          step,
          stepMany,
          maxSteps: Math.max(1, Math.ceil(position.current * SKIP_GROWTH)),
        });
        sync();
        return;
      }
      carry.current += seconds * rate;
      const count = Math.min(MAX_STEPS_PER_FRAME, Math.floor(carry.current));
      if (count <= 0) return;
      carry.current -= count;
      run(count);
      sync();
    },
    [preparing, done, skipping, rate, step, stepMany, run, sync],
  );

  // The first time the final state is rendered, its step becomes the end of the bar.
  if (finite && done && endAt === null && shown > 0) setEndAt(shown);

  // Replays after the reset has been rendered, so the steps apply to the fresh
  // state; layout effect so the reset state is never painted.
  useLayoutEffect(() => {
    const target = pendingReplay.current;
    if (target === null) return;
    pendingReplay.current = null;
    position.current = 0;
    run(target);
  }, [replayToken, run]);

  // A finite animation without a declared length finds its final step before
  // the first paint, so the bar spans the whole process from the start. The
  // search runs inside layout effects, which re-render synchronously before
  // the browser paints; only a long search spills into later frames, and the
  // drawing stays hidden until it ends.
  const searching = finite && steps === undefined && endAt === null && !discoveryFailed;
  useLayoutEffect(() => {
    if (!searching && discovery.current === null) return;
    if (handledToken.current === discoveryToken) return;
    handledToken.current = discoveryToken;
    const next = () => setDiscoveryToken((token) => token + 1);
    const restartAt = (state: Discovery) => {
      discovery.current = state;
      reset();
      position.current = 0;
      next();
    };
    const current = discovery.current;
    if (current === null) {
      discoveryStart.current = performance.now();
      sliceStart.current = discoveryStart.current;
      discoveryPasses.current = 0;
      setPreparing(true);
      restartAt({ phase: 'grow', before: 0 });
      return;
    }
    if (current.phase !== 'finish') {
      const tooLong = performance.now() - discoveryStart.current > DISCOVERY_BUDGET_MS;
      const tooFar = current.phase === 'grow' && !done && position.current >= DISCOVERY_MAX_STEPS;
      if (tooLong || tooFar) {
        restartAt({ phase: 'finish', end: null });
        return;
      }
    }
    discoveryPasses.current += 1;
    const sliceOver =
      discoveryPasses.current > DISCOVERY_PASSES_PER_SLICE ||
      performance.now() - sliceStart.current > DISCOVERY_SLICE_MS;
    if (sliceOver) {
      discoveryPasses.current = 0;
      // Lets the frame end before the next slice; the same phase is handled
      // again when the frame bumps the token.
      discoveryFrame.current = requestAnimationFrame(() => {
        sliceStart.current = performance.now();
        next();
      });
      return;
    }
    const narrow = (low: number, high: number) => {
      if (high - low <= 1) restartAt({ phase: 'finish', end: high });
      else {
        const probe = Math.floor((low + high) / 2);
        restartAt({ phase: 'replay', low, high, probe });
      }
    };
    switch (current.phase) {
      case 'grow':
        if (done) narrow(current.before, position.current);
        else {
          discovery.current = { phase: 'grow', before: position.current };
          run(Math.max(1, position.current));
          next();
        }
        return;
      case 'replay':
        discovery.current = { ...current, phase: 'probe' };
        run(current.probe);
        next();
        return;
      case 'probe':
        if (done) narrow(current.low, current.probe);
        else narrow(current.probe, current.high);
        return;
      case 'finish':
        discovery.current = null;
        setPreparing(false);
        setShown(0);
        setFurthest(0);
        if (current.end === null) setDiscoveryFailed(true);
        else setEndAt(current.end);
        return;
    }
  }, [searching, discoveryToken, reset, done, run]);

  useEffect(
    () => () => {
      if (discoveryFrame.current !== null) cancelAnimationFrame(discoveryFrame.current);
    },
    [],
  );

  // Until the end has been reached once its step is unknown, so the bar keeps
  // one extra position past the furthest step: moving there runs to the end.
  const knownEnd = steps !== undefined ? Math.max(0, Math.floor(steps)) : endAt;
  const unknownEnd = finite && knownEnd === null;
  const count = Math.min(MAX_REPLAY_STEPS, knownEnd ?? (unknownEnd ? furthest + 1 : furthest));
  const index = Math.min(shown, count);
  const goTo = (target: number) => {
    // While the final step is searched the simulation is reset and replayed;
    // a jump requested meanwhile would be lost, so the controls wait for it.
    if (preparing) return;
    const clamped = Math.min(Math.max(0, Math.round(target)), count);
    if (unknownEnd && clamped > furthest) {
      if (!done) {
        setSkipping(true);
        setPlaying(true);
      }
      return;
    }
    carry.current = 0;
    setSkipping(false);
    setPlaying(false);
    reset();
    position.current = 0;
    pendingReplay.current = clamped;
    setReplayToken((token) => token + 1);
    setShown(clamped);
  };
  const resetTimeline = useCallback(() => {
    position.current = 0;
    setShown(0);
    setFurthest(0);
    // New parameters can change where the animation ends, so it is found again.
    setEndAt(null);
    setDiscoveryFailed(false);
  }, []);
  const pause = useCallback(() => {
    setSkipping(false);
    setPlaying(false);
  }, []);

  return {
    playing: playing && !done && !preparing,
    speed,
    done,
    play: () => setPlaying(true),
    pause,
    toggle: () => {
      setSkipping(false);
      setPlaying((value) => !value);
    },
    stepOnce: () => {
      if (preparing) return;
      setSkipping(false);
      setPlaying(false);
      if (!done) {
        run(1);
        sync();
      }
    },
    restart: () => {
      carry.current = 0;
      setSkipping(false);
      reset();
      position.current = 0;
      setShown(0);
    },
    skipToEnd: finite
      ? () => {
          if (done || preparing) return;
          setSkipping(true);
          setPlaying(true);
        }
      : null,
    skipping: skipping && !done,
    preparing,
    setSpeed,
    advance,
    timeline: {
      index,
      count,
      goTo,
      stepBack: () => goTo(index - 1),
    },
    resetTimeline,
  };
}
