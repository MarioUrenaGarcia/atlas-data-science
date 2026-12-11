import { logFactorial } from '../distributions/special.ts';
import { mean, sum } from '../stats/index.ts';

/**
 * James-Stein estimate of a vector of means from one observation each, with
 * known variance sigma2, shrinking toward target. The positive-part version
 * never lets the factor become negative.
 */
export function jamesStein(
  x: readonly number[],
  sigma2 = 1,
  target = 0,
  positivePart = true,
): { estimate: number[]; factor: number } {
  const p = x.length;
  const norm2 = sum(x.map((v) => (v - target) ** 2));
  const raw = norm2 > 0 ? 1 - ((p - 2) * sigma2) / norm2 : 0;
  const factor = positivePart ? Math.max(0, raw) : raw;
  return { estimate: x.map((v) => target + factor * (v - target)), factor };
}

/** Risk (expected total squared error) of the plain estimate X, the same for every mean vector. */
export function mleRisk(p: number, sigma2 = 1): number {
  return p * sigma2;
}

/** Sum of squared errors between an estimate and the true vector. */
export function squaredError(estimate: readonly number[], truth: readonly number[]): number {
  return sum(estimate.map((v, i) => (v - (truth[i] ?? 0)) ** 2));
}

/**
 * James-Stein estimate toward the grand mean of the observations. Estimating
 * the target uses one degree of freedom, so the constant is p - 3.
 */
export function jamesSteinToMean(
  x: readonly number[],
  sigma2 = 1,
  positivePart = true,
): { estimate: number[]; factor: number } {
  const p = x.length;
  const m = mean(x);
  const norm2 = sum(x.map((v) => (v - m) ** 2));
  const raw = norm2 > 0 ? 1 - ((p - 3) * sigma2) / norm2 : 0;
  const factor = positivePart ? Math.max(0, raw) : raw;
  return { estimate: x.map((v) => m + factor * (v - m)), factor };
}

/** Mean squared error of c times the sample mean plus (1 - c) times a target m0. */
export function shrinkageMse(c: number, mu: number, target: number, variance: number): number {
  return c * c * variance + (1 - c) ** 2 * (mu - target) ** 2;
}

/**
 * Exact risk of the James-Stein estimate toward zero with unit variances:
 * p - (p - 2)^2 E[1 / chi2_p(lambda)], where the noncentral chi-square is a
 * Poisson mixture of central ones with lambda = ||theta||^2, so
 * E[1 / chi2] = sum_k Pois(k; lambda / 2) / (p - 2 + 2k).
 */
export function jamesSteinRisk(p: number, norm: number): number {
  const half = (norm * norm) / 2;
  // Poisson weights in log scale, so that large norms do not underflow to zero.
  const spread = 12 * Math.sqrt(half + 1) + 20;
  const from = Math.max(0, Math.floor(half - spread));
  const to = Math.ceil(half + spread);
  let expectation = 0;
  for (let k = from; k <= to; k += 1) {
    const logWeight = (k === 0 ? 0 : k * Math.log(half)) - half - logFactorial(k);
    expectation += Math.exp(logWeight) / (p - 2 + 2 * k);
  }
  return p - (p - 2) ** 2 * expectation;
}
