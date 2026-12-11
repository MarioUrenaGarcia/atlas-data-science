import { useCallback, useLayoutEffect, useRef, useState } from 'react';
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
    [done, skipping, rate, step, stepMany, run, sync],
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

  // Until the end has been reached once its step is unknown, so the bar keeps
  // one extra position past the furthest step: moving there runs to the end.
  const unknownEnd = finite && endAt === null;
  const count = Math.min(MAX_REPLAY_STEPS, endAt ?? (unknownEnd ? furthest + 1 : furthest));
  const index = Math.min(shown, count);
  const goTo = (target: number) => {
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
    setEndAt(null);
  }, []);

  return {
    playing: playing && !done,
    speed,
    done,
    play: () => setPlaying(true),
    pause: () => {
      setSkipping(false);
      setPlaying(false);
    },
    toggle: () => {
      setSkipping(false);
      setPlaying((value) => !value);
    },
    stepOnce: () => {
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
          if (done) return;
          setSkipping(true);
          setPlaying(true);
        }
      : null,
    skipping: skipping && !done,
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
