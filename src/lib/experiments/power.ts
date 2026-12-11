import { standardNormalCdf, standardNormalQuantile } from '../distributions/special.ts';

/**
 * Power of the two-sample z test for a difference of means δ with common
 * standard deviation σ and n units per group, at two-sided level α. The
 * statistic has standard error σ√(2/n); the far tail is included.
 */
export function twoSamplePower(
  delta: number,
  sigma: number,
  n: number,
  alpha: number,
  sides: 1 | 2 = 2,
): number {
  const se = sigma * Math.sqrt(2 / n);
  const z = standardNormalQuantile(1 - alpha / sides);
  const shift = delta / se;
  const upper = 1 - standardNormalCdf(z - shift);
  return sides === 2 ? upper + standardNormalCdf(-z - shift) : upper;
}

/** Units per group so that the two-sample test reaches the requested power. */
export function twoSampleSize(
  delta: number,
  sigma: number,
  alpha: number,
  power: number,
  sides: 1 | 2 = 2,
): number {
  const za = standardNormalQuantile(1 - alpha / sides);
  const zb = standardNormalQuantile(power);
  return Math.ceil((2 * (za + zb) ** 2 * sigma * sigma) / (delta * delta));
}

/** Minimum detectable effect with n units per group: (z_{1-α/2} + z_{1-β}) σ √(2/n). */
export function minimumDetectableEffect(
  sigma: number,
  n: number,
  alpha: number,
  power: number,
  sides: 1 | 2 = 2,
): number {
  const za = standardNormalQuantile(1 - alpha / sides);
  const zb = standardNormalQuantile(power);
  return (za + zb) * sigma * Math.sqrt(2 / n);
}

/** Standard deviation of a Bernoulli metric with rate p. */
export function bernoulliSd(p: number): number {
  return Math.sqrt(p * (1 - p));
}

/**
 * Days needed to reach n units per group when `daily` eligible users arrive
 * per day and a share `allocation` of them enters the experiment, split
 * evenly between `arms` variants.
 */
export function experimentDays(n: number, daily: number, allocation: number, arms = 2): number {
  return Math.ceil((n * arms) / (daily * allocation));
}
