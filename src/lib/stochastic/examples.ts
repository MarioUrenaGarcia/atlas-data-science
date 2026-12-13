import type { Random } from '../random/index.ts';
import { ar1Moments, simulateAR1, type CovarianceFunction } from './foundations.ts';

/**
 * Example processes used to teach the foundations: their time grids, exact
 * simulations and exact moments or covariance functions.
 */

/** Weather chain used as the discrete-time, discrete-state example: sunny, cloudy, rainy. */
export const WEATHER_TRANSITION = [
  [0.7, 0.2, 0.1],
  [0.3, 0.4, 0.3],
  [0.2, 0.3, 0.5],
];

export const TOY_PROCESS_IDS = ['markov', 'poisson', 'ar1', 'browniano', 'caminata'] as const;

export type ToyProcessId = (typeof TOY_PROCESS_IDS)[number];

export interface ToyProcessGrid {
  discreteTime: boolean;
  discreteState: boolean;
  horizon: number;
  /** Number of grid points, including t = 0. */
  points: number;
}

/**
 * Time grids of the classic examples. Discrete-time processes live on
 * 0, 1, ..., 30; continuous-time ones are sampled finely on [0, 10], fine
 * enough that the drawing is indistinguishable from the continuous path.
 */
export const TOY_PROCESS_GRID: Record<ToyProcessId, ToyProcessGrid> = {
  markov: { discreteTime: true, discreteState: true, horizon: 30, points: 31 },
  poisson: { discreteTime: false, discreteState: true, horizon: 10, points: 401 },
  ar1: { discreteTime: true, discreteState: false, horizon: 30, points: 31 },
  browniano: { discreteTime: false, discreteState: false, horizon: 10, points: 401 },
  caminata: { discreteTime: true, discreteState: true, horizon: 30, points: 31 },
};

/** AR(1) coefficient and noise, and Poisson rate, of the examples. */
export const TOY_AR_PHI = 0.7;
export const TOY_AR_SIGMA = 1;
export const TOY_POISSON_RATE = 1;
/** Initial law of the weather chain. */
const WEATHER_INITIAL = [0.5, 0.3, 0.2];

export function toyTimes(id: ToyProcessId): Float64Array {
  const { horizon, points } = TOY_PROCESS_GRID[id];
  return Float64Array.from({ length: points }, (_, i) => (horizon * i) / (points - 1));
}

/** One realization of an example process on its grid. */
export function simulateToyProcess(id: ToyProcessId, random: Random): Float64Array {
  const { horizon, points } = TOY_PROCESS_GRID[id];
  if (id === 'ar1') return simulateAR1(points - 1, TOY_AR_PHI, TOY_AR_SIGMA, 0, random);
  const dt = horizon / (points - 1);
  const values = new Float64Array(points);
  if (id === 'markov') values[0] = random.categorical(WEATHER_INITIAL);
  for (let i = 1; i < points; i += 1) {
    const previous = values[i - 1] ?? 0;
    switch (id) {
      case 'markov':
        values[i] = random.categorical(WEATHER_TRANSITION[previous] ?? [1]);
        break;
      case 'poisson':
        values[i] = previous + random.poisson(TOY_POISSON_RATE * dt);
        break;
      case 'browniano':
        values[i] = previous + Math.sqrt(dt) * random.normal();
        break;
      case 'caminata':
        values[i] = previous + (random.bernoulli(0.5) ? 1 : -1);
        break;
    }
  }
  return values;
}

/** Exact mean and variance of X_t for the examples with a closed form. */
export function toyMoments(id: ToyProcessId, t: number): { mean: number; variance: number } | null {
  switch (id) {
    case 'poisson':
      return { mean: TOY_POISSON_RATE * t, variance: TOY_POISSON_RATE * t };
    case 'browniano':
      return { mean: 0, variance: t };
    case 'caminata':
      return { mean: 0, variance: t };
    case 'ar1':
      return ar1Moments(t, TOY_AR_PHI, TOY_AR_SIGMA, 0);
    case 'markov':
      return null;
  }
}

export const FD_PROCESS_IDS = ['browniano', 'raiz-por-normal'] as const;

export type FdProcessId = (typeof FD_PROCESS_IDS)[number];

/**
 * Two processes with the same one-dimensional marginals N(0, t): Brownian
 * motion, with Cov(W_s, W_t) = min(s, t), and X_t = sqrt(t) Z with a single
 * standard normal Z, with Cov(X_s, X_t) = sqrt(s t).
 */
export function fdCovariance(id: FdProcessId): CovarianceFunction {
  return id === 'browniano'
    ? (s, t) => Math.min(s, t)
    : (s, t) => Math.sqrt(Math.max(0, s) * Math.max(0, t));
}

export function simulateFdProcess(
  id: FdProcessId,
  times: ArrayLike<number>,
  random: Random,
): Float64Array {
  const values = new Float64Array(times.length);
  if (id === 'raiz-por-normal') {
    const z = random.normal();
    for (let i = 0; i < times.length; i += 1) values[i] = Math.sqrt(times[i] ?? 0) * z;
    return values;
  }
  for (let i = 1; i < times.length; i += 1) {
    const dt = (times[i] ?? 0) - (times[i - 1] ?? 0);
    values[i] = (values[i - 1] ?? 0) + Math.sqrt(dt) * random.normal();
  }
  return values;
}

export const INCREMENT_PROCESS_IDS = [
  'browniano',
  'poisson',
  'browniano-reloj-cuadratico',
  'ornstein-uhlenbeck',
] as const;

export type IncrementProcessId = (typeof INCREMENT_PROCESS_IDS)[number];

export const INCREMENT_POISSON_RATE = 3;
export const INCREMENT_OU_THETA = 1.5;

/**
 * Covariance functions of the increment examples: Brownian motion min(s, t),
 * Poisson lambda min(s, t), the time-changed Brownian motion W(t^2) with
 * min(s^2, t^2), and the stationary Ornstein-Uhlenbeck process
 * exp(-theta |t - s|) / (2 theta) with unit volatility.
 */
export function incrementProcessCovariance(id: IncrementProcessId): CovarianceFunction {
  switch (id) {
    case 'browniano':
      return (s, t) => Math.min(s, t);
    case 'poisson':
      return (s, t) => INCREMENT_POISSON_RATE * Math.min(s, t);
    case 'browniano-reloj-cuadratico':
      return (s, t) => Math.min(s * s, t * t);
    case 'ornstein-uhlenbeck':
      return (s, t) => Math.exp(-INCREMENT_OU_THETA * Math.abs(t - s)) / (2 * INCREMENT_OU_THETA);
  }
}

/** E[X_t] of the increment examples: lambda t for Poisson, 0 for the others. */
export function incrementProcessMean(id: IncrementProcessId, t: number): number {
  return id === 'poisson' ? INCREMENT_POISSON_RATE * t : 0;
}

/** Exact simulation on a grid: independent Gaussian or Poisson increments, or the exact OU transition. */
export function simulateIncrementProcess(
  id: IncrementProcessId,
  times: ArrayLike<number>,
  random: Random,
): Float64Array {
  const values = new Float64Array(times.length);
  if (id === 'ornstein-uhlenbeck') {
    values[0] = random.normal(0, Math.sqrt(1 / (2 * INCREMENT_OU_THETA)));
  }
  for (let i = 1; i < times.length; i += 1) {
    const s = times[i - 1] ?? 0;
    const t = times[i] ?? 0;
    const previous = values[i - 1] ?? 0;
    switch (id) {
      case 'browniano':
        values[i] = previous + Math.sqrt(t - s) * random.normal();
        break;
      case 'poisson':
        values[i] = previous + random.poisson(INCREMENT_POISSON_RATE * (t - s));
        break;
      case 'browniano-reloj-cuadratico':
        values[i] = previous + Math.sqrt(t * t - s * s) * random.normal();
        break;
      case 'ornstein-uhlenbeck': {
        const decay = Math.exp(-INCREMENT_OU_THETA * (t - s));
        const sd = Math.sqrt((1 - decay * decay) / (2 * INCREMENT_OU_THETA));
        values[i] = previous * decay + sd * random.normal();
        break;
      }
    }
  }
  return values;
}

export const STATIONARITY_PROCESS_IDS = [
  'ar1-estacionario',
  'ar1-desde-lejos',
  'caminata-gaussiana',
  'alternante',
  'fase-aleatoria',
] as const;

export type StationarityProcessId = (typeof STATIONARITY_PROCESS_IDS)[number];

export const STATIONARITY_PHI = 0.8;
/** Noise standard deviation that gives the AR(1) examples unit stationary variance. */
export const STATIONARITY_SIGMA = Math.sqrt(1 - STATIONARITY_PHI * STATIONARITY_PHI);
export const STATIONARITY_START = 4;
export const STATIONARITY_WALK_SD = 0.5;
export const STATIONARITY_PERIOD = 12;
const SQRT3 = Math.sqrt(3);

/**
 * Examples for stationarity on t = 0..steps: a stationary AR(1); the same
 * recursion started at 4 (stationary only in the limit); a Gaussian random
 * walk (variance grows); independent values that alternate between N(0, 1)
 * and Uniform(-sqrt 3, sqrt 3), weakly but not strictly stationary; and a
 * random-phase cosine sqrt(2) cos(2 pi t / 12 + Phi), strictly stationary.
 */
export function simulateStationarityProcess(
  id: StationarityProcessId,
  steps: number,
  random: Random,
): Float64Array {
  switch (id) {
    case 'ar1-estacionario':
      return simulateAR1(steps, STATIONARITY_PHI, STATIONARITY_SIGMA, 0, random, true);
    case 'ar1-desde-lejos':
      return simulateAR1(steps, STATIONARITY_PHI, STATIONARITY_SIGMA, STATIONARITY_START, random);
    case 'caminata-gaussiana': {
      const path = new Float64Array(steps + 1);
      for (let t = 1; t <= steps; t += 1)
        path[t] = (path[t - 1] ?? 0) + STATIONARITY_WALK_SD * random.normal();
      return path;
    }
    case 'alternante':
      return Float64Array.from({ length: steps + 1 }, (_, t) =>
        t % 2 === 0 ? random.normal() : random.uniform(-SQRT3, SQRT3),
      );
    case 'fase-aleatoria': {
      const phase = random.uniform(0, 2 * Math.PI);
      return Float64Array.from(
        { length: steps + 1 },
        (_, t) => Math.SQRT2 * Math.cos((2 * Math.PI * t) / STATIONARITY_PERIOD + phase),
      );
    }
  }
}

/** Exact mean and variance of X_t for the stationarity examples. */
export function stationarityMoments(
  id: StationarityProcessId,
  t: number,
): { mean: number; variance: number } {
  switch (id) {
    case 'ar1-desde-lejos':
      return ar1Moments(t, STATIONARITY_PHI, STATIONARITY_SIGMA, STATIONARITY_START);
    case 'caminata-gaussiana':
      return { mean: 0, variance: STATIONARITY_WALK_SD * STATIONARITY_WALK_SD * t };
    default:
      return { mean: 0, variance: 1 };
  }
}

/** Density of X_t at x for the stationarity examples. */
export function stationarityDensity(id: StationarityProcessId, t: number, x: number): number {
  if (id === 'alternante' && t % 2 === 1) return Math.abs(x) <= SQRT3 ? 1 / (2 * SQRT3) : 0;
  if (id === 'fase-aleatoria') {
    // sqrt(2) cos(U) with U uniform has the arcsine-type density 1 / (pi sqrt(2 - x^2)).
    return Math.abs(x) < Math.SQRT2 ? 1 / (Math.PI * Math.sqrt(2 - x * x)) : 0;
  }
  const { mean, variance } = stationarityMoments(id, t);
  if (variance <= 0) return 0;
  return Math.exp(-((x - mean) ** 2) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
}
