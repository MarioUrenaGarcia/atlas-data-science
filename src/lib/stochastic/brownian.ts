import { standardNormalCdf } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';

/**
 * Standard Brownian motion sampled on a uniform grid of `steps` intervals
 * over [0, horizon], starting at 0. The increments are exact N(0, dt).
 */
export function brownianPath(steps: number, horizon: number, random: Random): Float64Array {
  const path = new Float64Array(steps + 1);
  const sd = Math.sqrt(horizon / steps);
  for (let i = 1; i <= steps; i += 1) path[i] = (path[i - 1] ?? 0) + sd * random.normal();
  return path;
}

/**
 * Doubles the resolution of a Brownian path on [0, horizon] by inserting the
 * midpoint of every interval. Given its endpoints a and b, the value at the
 * midpoint of an interval of length h is N((a + b) / 2, h / 4) (Brownian
 * bridge), so the refined path has exactly the law of Brownian motion on the
 * finer grid and agrees with the original path on the old points (Lévy's
 * construction).
 */
export function refineBrownian(path: Float64Array, horizon: number, random: Random): Float64Array {
  const steps = path.length - 1;
  const h = horizon / steps;
  const sd = Math.sqrt(h / 4);
  const refined = new Float64Array(2 * steps + 1);
  for (let i = 0; i < steps; i += 1) {
    const a = path[i] ?? 0;
    const b = path[i + 1] ?? 0;
    refined[2 * i] = a;
    refined[2 * i + 1] = (a + b) / 2 + sd * random.normal();
  }
  refined[2 * steps] = path[steps] ?? 0;
  return refined;
}

/**
 * Brownian bridge between the values `a` at time 0 and `b` at time `length`,
 * on `steps` intervals, used to fill in detail when zooming into a path.
 */
export function brownianBridge(
  a: number,
  b: number,
  length: number,
  steps: number,
  random: Random,
): Float64Array {
  const free = brownianPath(steps, length, random);
  const end = free[steps] ?? 0;
  const bridge = new Float64Array(steps + 1);
  for (let i = 0; i <= steps; i += 1) {
    const s = i / steps;
    bridge[i] = a + (b - a) * s + (free[i] ?? 0) - s * end;
  }
  return bridge;
}

export interface WalkPoint {
  /** Time at which the step was taken. */
  time: number;
  value: number;
}

/**
 * Skorokhod embedding of a simple random walk with steps of size `h` in a
 * sampled Brownian path: each step is the first time the path moves a
 * distance h away from the current walk value. By the strong Markov property
 * and symmetry the steps are independent fair signs, and the k-th step takes
 * on average h^2 units of time, so with h = 1 / sqrt(n) the walk S_k / sqrt(n)
 * observed at the hitting times stays uniformly close to the path. Returns the
 * walk values with the hitting times.
 */
export function embeddedWalk(path: Float64Array, horizon: number, h: number): WalkPoint[] {
  const steps = path.length - 1;
  const dt = horizon / steps;
  const points: WalkPoint[] = [{ time: 0, value: 0 }];
  let level = 0;
  for (let i = 1; i <= steps; i += 1) {
    const value = path[i] ?? 0;
    // A coarse grid step can cross several levels at once; each crossing is a walk step.
    while (Math.abs(value - level) >= h) {
      level += value > level ? h : -h;
      points.push({ time: i * dt, value: level });
    }
  }
  return points;
}

/**
 * Value at time t of a walk with steps of size 1 / sqrt(n) taken at times
 * k / n, the rescaled walk of Donsker's theorem: S_floor(nt) / sqrt(n).
 */
export function walkAtGrid(points: readonly WalkPoint[], t: number, n: number): number {
  const k = Math.min(points.length - 1, Math.floor(n * t + 1e-9));
  return points[k]?.value ?? 0;
}

/** Sum of |increments|^power over the grid that keeps every `stride`-th point. */
export function variationSum(path: Float64Array, stride: number, power: number): number {
  let sum = 0;
  for (let i = stride; i < path.length; i += stride) {
    sum += Math.abs((path[i] ?? 0) - (path[i - stride] ?? 0)) ** power;
  }
  return sum;
}

/** Running quadratic variation sum_{t_k <= t} (Delta W_k)^2 at every grid point. */
export function runningQuadraticVariation(path: Float64Array): Float64Array {
  const result = new Float64Array(path.length);
  for (let i = 1; i < path.length; i += 1) {
    const d = (path[i] ?? 0) - (path[i - 1] ?? 0);
    result[i] = (result[i - 1] ?? 0) + d * d;
  }
  return result;
}

/** Number of sign changes along the sampled path, ignoring exact zeros. */
export function signChanges(path: ArrayLike<number>, from = 0, to = path.length - 1): number {
  let count = 0;
  let previous = 0;
  for (let i = from; i <= to; i += 1) {
    const sign = Math.sign(path[i] ?? 0);
    if (sign === 0) continue;
    if (previous !== 0 && sign !== previous) count += 1;
    previous = sign;
  }
  return count;
}

/**
 * Density of the first time a Brownian motion with drift mu and volatility
 * sigma, started at 0, hits the level a > 0 (inverse Gaussian when mu > 0):
 * a / (sigma sqrt(2 pi t^3)) exp(-(a - mu t)^2 / (2 sigma^2 t)).
 */
export function firstPassageDensity(a: number, t: number, mu = 0, sigma = 1): number {
  if (t <= 0) return 0;
  const level = Math.abs(a);
  const drift = a >= 0 ? mu : -mu;
  return (
    (level / (sigma * Math.sqrt(2 * Math.PI * t ** 3))) *
    Math.exp(-((level - drift * t) ** 2) / (2 * sigma * sigma * t))
  );
}

/**
 * P(tau_a <= t) for Brownian motion with drift. With mu = 0 it is the
 * reflection principle, 2 P(W_t >= a) = 2 (1 - Phi(a / sqrt(t))).
 */
export function firstPassageCdf(a: number, t: number, mu = 0, sigma = 1): number {
  if (t <= 0) return 0;
  const level = Math.abs(a);
  const drift = a >= 0 ? mu : -mu;
  const s = sigma * Math.sqrt(t);
  const first = standardNormalCdf((drift * t - level) / s);
  const exponent = (2 * drift * level) / (sigma * sigma);
  // exp(exponent) * Phi(.) can overflow times underflow; combine in logs when large.
  const second =
    exponent > 50
      ? Math.exp(exponent + Math.log(Math.max(1e-300, standardNormalCdf((-level - drift * t) / s))))
      : Math.exp(exponent) * standardNormalCdf((-level - drift * t) / s);
  return Math.min(1, first + second);
}

/** Probability that the level a is ever reached: 1 when the drift points to it, exp(2 mu a / sigma^2) otherwise. */
export function hittingProbability(a: number, mu = 0, sigma = 1): number {
  const drift = a >= 0 ? mu : -mu;
  return drift >= 0 ? 1 : Math.exp((2 * drift * Math.abs(a)) / (sigma * sigma));
}

/** Mean first passage time a / mu when the drift points to the level, infinite otherwise. */
export function firstPassageMean(a: number, mu = 0): number {
  const drift = a >= 0 ? mu : -mu;
  return drift > 0 ? Math.abs(a) / drift : Number.POSITIVE_INFINITY;
}

export interface Passage {
  /** Hitting time, or null when the level was not reached before tMax. */
  time: number | null;
  path: Float64Array;
}

/**
 * Simulates X_t = mu t + sigma W_t on a grid of size dt until it reaches a
 * (positive or negative) or tMax. Between grid points the path is a Brownian
 * bridge, which crosses a level it did not reach at the endpoints with
 * probability exp(-2 (a - x0)(a - x1) / (sigma^2 dt)); sampling that event
 * removes the delay a plain grid check would add to the hitting times.
 */
export function simulateFirstPassage(
  a: number,
  mu: number,
  sigma: number,
  dt: number,
  tMax: number,
  random: Random,
  keepPath = false,
): Passage {
  const steps = Math.ceil(tMax / dt);
  const values: number[] = keepPath ? [0] : [];
  const sd = sigma * Math.sqrt(dt);
  let x = 0;
  for (let i = 1; i <= steps; i += 1) {
    const next = x + mu * dt + sd * random.normal();
    const crossed = a > 0 ? next >= a : next <= a;
    let hit = crossed;
    if (!crossed) {
      const gap = (a - x) * (a - next);
      hit = random.uniform() < Math.exp((-2 * gap) / (sigma * sigma * dt));
    }
    if (hit) {
      if (keepPath) values.push(a);
      // Linear interpolation inside the step; the error is below dt.
      const fraction = crossed ? Math.min(1, Math.max(0, (a - x) / (next - x))) : random.uniform();
      return { time: (i - 1 + fraction) * dt, path: Float64Array.from(values) };
    }
    x = next;
    if (keepPath) values.push(x);
  }
  return { time: null, path: Float64Array.from(values) };
}

/** Reflection of a path after it first reaches the level a: values 2a - W_t from then on. */
export function reflectAfterHit(path: Float64Array, a: number): Float64Array {
  const reflected = Float64Array.from(path);
  let hit = false;
  for (let i = 0; i < path.length; i += 1) {
    const value = path[i] ?? 0;
    if (!hit && (a >= 0 ? value >= a : value <= a)) hit = true;
    if (hit) reflected[i] = 2 * a - value;
  }
  return reflected;
}

export interface StochasticSums {
  /** Itô sum: integrand at the left endpoint. */
  left: number;
  /** Stratonovich sum: average of both endpoints. */
  midpoint: number;
  /** Integrand at the right endpoint. */
  right: number;
}

/**
 * Riemann sums of int_0^T W dW on the grid that keeps every `stride`-th
 * point. They telescope: left = (W_T^2 - Q) / 2, midpoint = W_T^2 / 2 and
 * right = (W_T^2 + Q) / 2, where Q is the sum of squared increments.
 */
export function stochasticSums(path: Float64Array, stride = 1): StochasticSums {
  let left = 0;
  let midpoint = 0;
  let right = 0;
  for (let i = stride; i < path.length; i += stride) {
    const a = path[i - stride] ?? 0;
    const b = path[i] ?? 0;
    const d = b - a;
    left += a * d;
    midpoint += ((a + b) / 2) * d;
    right += b * d;
  }
  return { left, midpoint, right };
}

/** Running Itô sum sum_{k < i} W_k (W_{k+1} - W_k) at every grid point. */
export function runningItoIntegral(path: Float64Array): Float64Array {
  const result = new Float64Array(path.length);
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1] ?? 0;
    result[i] = (result[i - 1] ?? 0) + a * ((path[i] ?? 0) - a);
  }
  return result;
}

/** Largest |f(t)| difference between two functions sampled on the same grid. */
export function supDistance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let best = 0;
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i += 1) best = Math.max(best, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
  return best;
}

/** Least squares slope of log y against log x, for convergence orders and scaling exponents. */
export function logLogSlope(points: readonly { x: number; y: number }[]): number {
  const valid = points.filter((p) => p.x > 0 && p.y > 0);
  const n = valid.length;
  if (n < 2) return Number.NaN;
  let sx = 0;
  let sy = 0;
  for (const p of valid) {
    sx += Math.log(p.x);
    sy += Math.log(p.y);
  }
  const mx = sx / n;
  const my = sy / n;
  let num = 0;
  let den = 0;
  for (const p of valid) {
    num += (Math.log(p.x) - mx) * (Math.log(p.y) - my);
    den += (Math.log(p.x) - mx) ** 2;
  }
  return num / den;
}
