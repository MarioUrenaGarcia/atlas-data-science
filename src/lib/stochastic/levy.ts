import { stable } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';

export interface JumpDiffusionParameters {
  /** Drift of the continuous part. */
  mu: number;
  /** Volatility of the continuous part. */
  sigma: number;
  /** Rate of the Poisson jumps. */
  lambda: number;
  /** Mean of the normal jump sizes. */
  jumpMean: number;
  /** Standard deviation of the normal jump sizes. */
  jumpSd: number;
}

export interface LevyPath {
  values: Float64Array;
  /** Grid indices at which at least one jump happened. */
  jumps: number[];
}

/**
 * Brownian motion with drift plus a compound Poisson process with normal
 * jumps, the simplest Lévy process with both parts of the Lévy-Itô
 * decomposition, sampled exactly on the grid.
 */
export function jumpDiffusionPath(
  p: JumpDiffusionParameters,
  steps: number,
  horizon: number,
  random: Random,
): LevyPath {
  const dt = horizon / steps;
  const sd = Math.sqrt(dt);
  const values = new Float64Array(steps + 1);
  const jumps: number[] = [];
  for (let i = 1; i <= steps; i += 1) {
    let x = (values[i - 1] ?? 0) + p.mu * dt + p.sigma * sd * random.normal();
    const count = p.lambda > 0 ? random.poisson(p.lambda * dt) : 0;
    for (let k = 0; k < count; k += 1) x += random.normal(p.jumpMean, p.jumpSd);
    if (count > 0) jumps.push(i);
    values[i] = x;
  }
  return { values, jumps };
}

/** Mean and variance of X_t for the jump diffusion: t (mu + lambda m) and t (sigma^2 + lambda (s^2 + m^2)). */
export function jumpDiffusionMoments(
  p: JumpDiffusionParameters,
  t: number,
): { mean: number; variance: number } {
  return {
    mean: t * (p.mu + p.lambda * p.jumpMean),
    variance: t * (p.sigma * p.sigma + p.lambda * (p.jumpSd * p.jumpSd + p.jumpMean * p.jumpMean)),
  };
}

/**
 * Symmetric alpha-stable Lévy motion: by self-similarity the increments over
 * a step dt are dt^{1/alpha} times a standard symmetric stable variable.
 * For alpha = 2 this is Brownian motion with variance 2t.
 */
export function stableLevyPath(
  alpha: number,
  scale: number,
  steps: number,
  horizon: number,
  random: Random,
): Float64Array {
  const dt = horizon / steps;
  const law = stable(alpha, 0, 1, 0);
  const factor = scale * dt ** (1 / alpha);
  const values = new Float64Array(steps + 1);
  for (let i = 1; i <= steps; i += 1)
    values[i] = (values[i - 1] ?? 0) + factor * law.sample(random);
  return values;
}

/** Largest absolute increment of a sampled path, a simple indicator of jumps. */
export function largestIncrement(values: ArrayLike<number>): number {
  let best = 0;
  for (let i = 1; i < values.length; i += 1) {
    best = Math.max(best, Math.abs((values[i] ?? 0) - (values[i - 1] ?? 0)));
  }
  return best;
}
