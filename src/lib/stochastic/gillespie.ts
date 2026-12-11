import type { Random } from '../random/index.ts';

/**
 * Gillespie's stochastic simulation algorithm (direct method) for systems of
 * reactions among species counts, and the deterministic rate equations that
 * describe the same system in the limit of large populations.
 */

export interface Reaction {
  name: string;
  /** Propensity a_j(x): rate at which the reaction fires in state x. */
  propensity: (state: readonly number[]) => number;
  /** Change of each species count when the reaction fires. */
  change: readonly number[];
}

export interface ReactionSystem {
  species: readonly string[];
  reactions: readonly Reaction[];
  /** Right-hand side of the mean-field equations dx/dt = f(x). */
  drift: (state: readonly number[]) => number[];
}

export interface GillespieStep {
  /** Waiting time until the reaction, exponential with rate a0. */
  tau: number;
  /** Index of the reaction that fired, or -1 when every propensity is zero. */
  reaction: number;
  propensities: number[];
  total: number;
  /** The two uniforms used: u1 for the time, u2 for the choice. */
  u1: number;
  u2: number;
}

/** Draws the next reaction and its waiting time without changing the state. */
export function gillespieStep(
  system: ReactionSystem,
  state: readonly number[],
  random: Random,
): GillespieStep {
  const propensities = system.reactions.map((r) => Math.max(0, r.propensity(state)));
  const total = propensities.reduce((sum, a) => sum + a, 0);
  const u1 = random.next();
  const u2 = random.next();
  if (total <= 0)
    return { tau: Number.POSITIVE_INFINITY, reaction: -1, propensities, total, u1, u2 };
  // 1 - u1 lies in (0, 1], so the logarithm is finite.
  const tau = -Math.log(1 - u1) / total;
  let cumulative = 0;
  let reaction = propensities.length - 1;
  for (let j = 0; j < propensities.length; j += 1) {
    cumulative += propensities[j] ?? 0;
    if (u2 * total < cumulative) {
      reaction = j;
      break;
    }
  }
  return { tau, reaction, propensities, total, u1, u2 };
}

export function applyReaction(
  system: ReactionSystem,
  state: readonly number[],
  reaction: number,
): number[] {
  const change = system.reactions[reaction]?.change ?? [];
  return state.map((x, i) => x + (change[i] ?? 0));
}

export interface Trajectory {
  times: number[];
  states: number[][];
  /** Number of reactions fired. */
  events: number;
}

/** Simulates one trajectory up to time `horizon` or until no reaction can fire. */
export function gillespieTrajectory(
  system: ReactionSystem,
  initial: readonly number[],
  horizon: number,
  random: Random,
  maxEvents = 1_000_000,
): Trajectory {
  const times = [0];
  const states = [[...initial]];
  let t = 0;
  let state = [...initial];
  let events = 0;
  while (events < maxEvents) {
    const step = gillespieStep(system, state, random);
    if (step.reaction < 0 || t + step.tau > horizon) break;
    t += step.tau;
    state = applyReaction(system, state, step.reaction);
    times.push(t);
    states.push(state);
    events += 1;
  }
  return { times, states, events };
}

/** State of a step trajectory at time t (right-continuous). */
export function stateAt(trajectory: Trajectory, t: number): number[] {
  let lo = 0;
  let hi = trajectory.times.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((trajectory.times[mid] ?? 0) <= t) lo = mid;
    else hi = mid - 1;
  }
  return trajectory.states[lo] ?? [];
}

/** Classical fourth-order Runge-Kutta for the mean-field equations, sampled every `dt`. */
export function rateEquations(
  system: ReactionSystem,
  initial: readonly number[],
  horizon: number,
  dt: number,
): { times: number[]; states: number[][] } {
  const times = [0];
  const states = [[...initial]];
  let x = [...initial];
  const steps = Math.max(1, Math.ceil(horizon / dt));
  const h = horizon / steps;
  const add = (a: readonly number[], b: readonly number[], scale: number) =>
    a.map((v, i) => v + scale * (b[i] ?? 0));
  for (let s = 1; s <= steps; s += 1) {
    const k1 = system.drift(x);
    const k2 = system.drift(add(x, k1, h / 2));
    const k3 = system.drift(add(x, k2, h / 2));
    const k4 = system.drift(add(x, k3, h));
    x = x.map(
      (v, i) => v + (h / 6) * ((k1[i] ?? 0) + 2 * (k2[i] ?? 0) + 2 * (k3[i] ?? 0) + (k4[i] ?? 0)),
    );
    times.push(s * h);
    states.push(x);
  }
  return { times, states };
}

/** Immigration and death: 0 -> X at rate k, X -> 0 at rate gamma per molecule. */
export function immigrationDeath(k: number, gamma: number): ReactionSystem {
  return {
    species: ['X'],
    reactions: [
      { name: 'producción', propensity: () => k, change: [1] },
      { name: 'degradación', propensity: ([x = 0]) => gamma * x, change: [-1] },
    ],
    drift: ([x = 0]) => [k - gamma * x],
  };
}

/**
 * Stochastic SIR epidemic in a closed population of size N: infection
 * S + I -> 2I at rate beta S I / N and recovery I -> R at rate gamma I.
 */
export function sirSystem(beta: number, gamma: number, population: number): ReactionSystem {
  return {
    species: ['S', 'I', 'R'],
    reactions: [
      {
        name: 'contagio',
        propensity: ([s = 0, i = 0]) => (beta * s * i) / population,
        change: [-1, 1, 0],
      },
      { name: 'recuperación', propensity: ([, i = 0]) => gamma * i, change: [0, -1, 1] },
    ],
    drift: ([s = 0, i = 0]) => {
      const infection = (beta * s * i) / population;
      return [-infection, infection - gamma * i, gamma * i];
    },
  };
}

/**
 * Lotka-Volterra predator and prey: prey birth X -> 2X at rate a X, predation
 * X + Y -> 2Y at rate b X Y and predator death Y -> 0 at rate c Y.
 */
export function lotkaVolterra(a: number, b: number, c: number): ReactionSystem {
  return {
    species: ['presas', 'depredadores'],
    reactions: [
      { name: 'nacimiento de presa', propensity: ([x = 0]) => a * x, change: [1, 0] },
      { name: 'depredación', propensity: ([x = 0, y = 0]) => b * x * y, change: [-1, 1] },
      { name: 'muerte de depredador', propensity: ([, y = 0]) => c * y, change: [0, -1] },
    ],
    drift: ([x = 0, y = 0]) => [a * x - b * x * y, b * x * y - c * y],
  };
}

/** Exact mean of immigration-death started at x0: k/gamma + (x0 - k/gamma) e^{-gamma t}. */
export function immigrationDeathMean(k: number, gamma: number, x0: number, t: number): number {
  const stationary = k / gamma;
  return stationary + (x0 - stationary) * Math.exp(-gamma * t);
}

/**
 * Final size of the deterministic SIR epidemic: the fraction z of the
 * population ever infected solves z = 1 - (s0) exp(-R0 z), here with
 * s0 the initial susceptible fraction. Solved by fixed-point iteration.
 */
export function sirFinalSize(r0: number, s0 = 1): number {
  let z = 0.99;
  for (let i = 0; i < 500; i += 1) z = 1 - s0 * Math.exp(-r0 * z);
  return z;
}
