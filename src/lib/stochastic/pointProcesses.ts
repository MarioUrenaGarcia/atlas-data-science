import { exponential, gamma, lognormal, uniform } from '../distributions/continuous.ts';
import type { ContinuousDistribution } from '../distributions/types.ts';
import type { Random } from '../random/index.ts';

/** Arrival times of a homogeneous Poisson process with the given rate on [0, horizon]. */
export function poissonArrivals(rate: number, horizon: number, random: Random): number[] {
  const times: number[] = [];
  if (rate <= 0) return times;
  let t = random.exponential(rate);
  while (t <= horizon) {
    times.push(t);
    t += random.exponential(rate);
  }
  return times;
}

/** Number of arrival times less than or equal to t, for a sorted list (binary search). */
export function countUpTo(times: readonly number[], t: number): number {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((times[mid] ?? Infinity) <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Differences between consecutive arrivals, starting from time zero. */
export function interarrivalTimes(times: readonly number[]): number[] {
  return times.map((t, i) => t - (i === 0 ? 0 : (times[i - 1] ?? 0)));
}

export interface ThinningCandidate {
  time: number;
  /** Height u * maxRate of the candidate inside the bounding rectangle. */
  height: number;
  accepted: boolean;
}

/**
 * Lewis-Shedler thinning: candidates come from a homogeneous process with
 * rate maxRate and each one is kept with probability intensity(t) / maxRate.
 * The kept times form a nonhomogeneous Poisson process with that intensity,
 * provided intensity(t) <= maxRate on the whole interval.
 */
export function thinnedArrivals(
  intensity: (t: number) => number,
  maxRate: number,
  horizon: number,
  random: Random,
): ThinningCandidate[] {
  return poissonArrivals(maxRate, horizon, random).map((time) => {
    const height = random.uniform(0, maxRate);
    return { time, height, accepted: height < intensity(time) };
  });
}

/** Integral of a function over [a, b] with the composite Simpson rule. */
export function integrate(f: (x: number) => number, a: number, b: number, intervals = 200): number {
  if (b <= a) return 0;
  const n = intervals % 2 === 0 ? intervals : intervals + 1;
  const h = (b - a) / n;
  let total = f(a) + f(b);
  for (let i = 1; i < n; i += 1) total += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  return (total * h) / 3;
}

export interface CompoundMoments {
  mean: number;
  variance: number;
}

/**
 * Mean and variance of a compound Poisson sum S(t) = Y_1 + ... + Y_N(t):
 * E[S] = lambda t E[Y] and Var(S) = lambda t E[Y^2] (Wald and the law of total variance).
 */
export function compoundPoissonMoments(
  rate: number,
  t: number,
  jumpMean: number,
  jumpSecondMoment: number,
): CompoundMoments {
  return { mean: rate * t * jumpMean, variance: rate * t * jumpSecondMoment };
}

/** Arrival times of a renewal process whose interarrival times come from `sample`. */
export function renewalArrivals(sample: () => number, horizon: number): number[] {
  const times: number[] = [];
  let t = sample();
  while (t <= horizon) {
    times.push(t);
    t += sample();
  }
  return times;
}

/**
 * Renewal function m(t) = E[N(t)] on a grid t_k = k h, solving the renewal
 * equation m(t) = F(t) + integral_0^t m(t - s) dF(s) as a Stieltjes sum over
 * the increments of F. Working with F instead of the density keeps the scheme
 * accurate for laws whose density has a sharp peak near zero, such as the
 * bursty lognormal, where a quadrature of the density on a coarse grid loses
 * most of the mass.
 */
export function renewalFunction(
  cdf: (t: number) => number,
  horizon: number,
  steps = 400,
): number[] {
  const h = horizon / steps;
  const F = Array.from({ length: steps + 1 }, (_, k) => cdf(k * h));
  const dF = F.map((value, k) => (k === 0 ? value : value - (F[k - 1] ?? 0)));
  const m = new Array<number>(steps + 1).fill(0);
  m[0] = F[0] ?? 0;
  for (let k = 1; k <= steps; k += 1) {
    // Each increment of F on (t_{j-1}, t_j] is paired with the average of m at
    // the two ends of t_k - s; the j = 1 term contains m(t_k) itself, which is
    // solved for explicitly.
    let sum = 0.5 * (dF[1] ?? 0) * (m[k - 1] ?? 0);
    for (let j = 2; j <= k; j += 1) {
      sum += 0.5 * (dF[j] ?? 0) * ((m[k - j] ?? 0) + (m[k - j + 1] ?? 0));
    }
    m[k] = ((F[k] ?? 0) + sum) / (1 - 0.5 * (dF[1] ?? 0));
  }
  return m;
}

/**
 * Mean length of the interval that covers a fixed inspection time in the
 * long run: E[X^2] / E[X], which exceeds E[X] unless X is constant.
 */
export function lengthBiasedMean(mean: number, variance: number): number {
  return (variance + mean * mean) / mean;
}

/** For each inspection time, the renewal interval [start, end) that contains it, or null. */
export function coveringIntervals(
  arrivals: readonly number[],
  inspections: readonly number[],
): ({ start: number; end: number } | null)[] {
  return inspections.map((time) => {
    const index = countUpTo(arrivals, time);
    if (index === 0 || index >= arrivals.length) return null;
    return { start: arrivals[index - 1] ?? 0, end: arrivals[index] ?? 0 };
  });
}

export interface HawkesParameters {
  /** Baseline (immigrant) rate. */
  mu: number;
  /** Jump of the intensity after each event. */
  alpha: number;
  /** Decay rate of the excitation. */
  beta: number;
}

export interface HawkesEvent {
  time: number;
  /** Index of the event that triggered it, or -1 for a baseline event. */
  parent: number;
}

/** Conditional intensity mu + sum of alpha exp(-beta (t - t_i)) over events before t. */
export function hawkesIntensity(
  times: readonly number[],
  t: number,
  { mu, alpha, beta }: HawkesParameters,
): number {
  let total = mu;
  for (const time of times) {
    if (time >= t) break;
    total += alpha * Math.exp(-beta * (t - time));
  }
  return total;
}

/** Branching ratio alpha / beta: expected number of direct offspring of each event. */
export function hawkesBranchingRatio({ alpha, beta }: HawkesParameters): number {
  return alpha / beta;
}

/** Long-run event rate mu / (1 - alpha / beta), finite only when the branching ratio is below 1. */
export function hawkesStationaryRate(parameters: HawkesParameters): number {
  const n = hawkesBranchingRatio(parameters);
  return n < 1 ? parameters.mu / (1 - n) : Infinity;
}

/**
 * Hawkes process with exponential kernel simulated through its cluster
 * representation: baseline events form a Poisson process of rate mu and each
 * event has Poisson(alpha / beta) children at Exp(beta) delays. Each event
 * records its parent so clusters can be drawn. At most `maxEvents` are kept.
 */
export function simulateHawkes(
  parameters: HawkesParameters,
  horizon: number,
  random: Random,
  maxEvents = 5000,
): HawkesEvent[] {
  const { mu, alpha, beta } = parameters;
  const events: { time: number; parent: number; id: number }[] = [];
  const queue: { time: number; id: number }[] = [];
  let nextId = 0;
  for (const time of poissonArrivals(mu, horizon, random)) {
    const id = nextId++;
    events.push({ time, parent: -1, id });
    queue.push({ time, id });
  }
  const ratio = alpha / beta;
  while (queue.length > 0 && events.length < maxEvents) {
    const event = queue.pop();
    if (!event) break;
    const children = random.poisson(ratio);
    for (let k = 0; k < children && events.length < maxEvents; k += 1) {
      const time = event.time + random.exponential(beta);
      if (time > horizon) continue;
      const id = nextId++;
      events.push({ time, parent: event.id, id });
      queue.push({ time, id });
    }
  }
  events.sort((a, b) => a.time - b.time);
  const position = new Map<number, number>();
  events.forEach((event, index) => position.set(event.id, index));
  return events.map((event) => ({
    time: event.time,
    parent: event.parent < 0 ? -1 : (position.get(event.parent) ?? -1),
  }));
}

export const INTERARRIVAL_IDS = [
  'exponencial',
  'uniforme',
  'gamma',
  'lognormal',
  'casi-constante',
] as const;
export type InterarrivalId = (typeof INTERARRIVAL_IDS)[number];

/** Coefficient of variation of the lognormal interarrival law (bursty arrivals). */
const LOGNORMAL_CV = 2;
/** Shape of the gamma interarrival law; coefficient of variation 1 / sqrt(4) = 0.5. */
const GAMMA_SHAPE = 4;
/** Half width, relative to the mean, of the nearly constant law. */
const NEAR_CONSTANT_SPREAD = 0.1;

/**
 * Interarrival distributions with mean `mean` and increasing irregularity:
 * casi-constante (CV 0.06), gamma (CV 0.5), uniforme on [0, 2 mean] (CV 0.58),
 * exponencial (CV 1, the Poisson case) and lognormal (CV 2).
 */
export function interarrivalLaw(id: InterarrivalId, mean: number): ContinuousDistribution {
  switch (id) {
    case 'exponencial':
      return exponential(1 / mean);
    case 'uniforme':
      return uniform(0, 2 * mean);
    case 'gamma':
      return gamma(GAMMA_SHAPE, GAMMA_SHAPE / mean);
    case 'lognormal': {
      const s2 = Math.log(1 + LOGNORMAL_CV * LOGNORMAL_CV);
      return lognormal(Math.log(mean) - s2 / 2, Math.sqrt(s2));
    }
    case 'casi-constante':
      return uniform((1 - NEAR_CONSTANT_SPREAD) * mean, (1 + NEAR_CONSTANT_SPREAD) * mean);
  }
}

export const INTENSITY_IDS = ['senoidal', 'hora-pico', 'creciente', 'escalon'] as const;
export type IntensityId = (typeof INTENSITY_IDS)[number];

export interface IntensityProfile {
  intensity: (t: number) => number;
  /** Upper bound of the intensity on [0, horizon], used for thinning. */
  max: number;
}

/**
 * Intensity functions on [0, horizon] whose peak value is `peak`:
 * a sinusoid with two cycles, two rush-hour bumps over a low base, a linear
 * ramp and a step that jumps from a quarter of the peak to the peak at the middle.
 */
export function intensityProfile(id: IntensityId, peak: number, horizon: number): IntensityProfile {
  switch (id) {
    case 'senoidal':
      return {
        intensity: (t) => (peak / 2) * (1 + Math.sin((4 * Math.PI * t) / horizon)),
        max: peak,
      };
    case 'hora-pico': {
      const width = horizon / 14;
      const bump = (t: number, center: number) => Math.exp(-((t - center) ** 2) / (2 * width ** 2));
      return {
        intensity: (t) =>
          peak * (0.15 + 0.85 * Math.max(bump(t, horizon * 0.3), bump(t, horizon * 0.72))),
        max: peak,
      };
    }
    case 'creciente':
      return { intensity: (t) => peak * (0.1 + (0.9 * t) / horizon), max: peak };
    case 'escalon':
      return { intensity: (t) => (t < horizon / 2 ? peak / 4 : peak), max: peak };
  }
}

export const JUMP_IDS = ['exponencial', 'constante', 'uniforme', 'normal'] as const;
export type JumpId = (typeof JUMP_IDS)[number];

export interface JumpLaw {
  mean: number;
  variance: number;
  sample: (random: Random) => number;
}

/**
 * Jump sizes of a compound Poisson process with mean `mean`: exponential,
 * constant, uniform on [0, 2 mean], and normal with standard deviation
 * 1.5 |mean|, which also produces negative jumps.
 */
export function jumpLaw(id: JumpId, mean: number): JumpLaw {
  switch (id) {
    case 'exponencial':
      return { mean, variance: mean * mean, sample: (random) => random.exponential(1 / mean) };
    case 'constante':
      return { mean, variance: 0, sample: () => mean };
    case 'uniforme':
      return { mean, variance: (mean * mean) / 3, sample: (random) => random.uniform(0, 2 * mean) };
    case 'normal': {
      const sd = 1.5 * Math.abs(mean);
      return { mean, variance: sd * sd, sample: (random) => random.normal(mean, sd) };
    }
  }
}
