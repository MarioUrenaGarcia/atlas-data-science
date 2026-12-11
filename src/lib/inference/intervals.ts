import { beta, binomial, chiSquare, fisherF, normal, studentT } from '../distributions/index.ts';
import { mean, variance } from '../stats/index.ts';

export interface Interval {
  lower: number;
  upper: number;
}

const standardNormal = normal(0, 1);

/** Two-sided normal critical value z_{1 - alpha/2}. */
export function zCritical(level: number): number {
  return standardNormal.quantile(1 - (1 - level) / 2);
}

/** Two-sided t critical value with the given degrees of freedom. */
export function tCritical(level: number, degrees: number): number {
  return studentT(degrees).quantile(1 - (1 - level) / 2);
}

/** Interval for a mean with known standard deviation sigma. */
export function zMeanInterval(data: readonly number[], sigma: number, level: number): Interval {
  const m = mean(data);
  const half = (zCritical(level) * sigma) / Math.sqrt(data.length);
  return { lower: m - half, upper: m + half };
}

/** Interval for a mean with unknown variance, based on the t distribution. */
export function tMeanInterval(data: readonly number[], level: number): Interval {
  const n = data.length;
  const m = mean(data);
  const half = (tCritical(level, n - 1) * Math.sqrt(variance(data))) / Math.sqrt(n);
  return { lower: m - half, upper: m + half };
}

export type ProportionMethod =
  'wald' | 'wilson' | 'clopper-pearson' | 'agresti-coull' | 'verosimilitud';

/** Confidence interval for a binomial proportion from x successes in n trials. */
export function proportionInterval(
  x: number,
  n: number,
  level: number,
  method: ProportionMethod,
): Interval {
  const z = zCritical(level);
  const p = x / n;
  switch (method) {
    case 'wald': {
      const half = z * Math.sqrt((p * (1 - p)) / n);
      return { lower: p - half, upper: p + half };
    }
    case 'wilson': {
      const z2 = z * z;
      const center = (p + z2 / (2 * n)) / (1 + z2 / n);
      const half = (z / (1 + z2 / n)) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
      return { lower: center - half, upper: center + half };
    }
    case 'agresti-coull': {
      const z2 = z * z;
      const nTilde = n + z2;
      const pTilde = (x + z2 / 2) / nTilde;
      const half = z * Math.sqrt((pTilde * (1 - pTilde)) / nTilde);
      return { lower: pTilde - half, upper: pTilde + half };
    }
    case 'clopper-pearson': {
      const a = (1 - level) / 2;
      const lower = x === 0 ? 0 : beta(x, n - x + 1).quantile(a);
      const upper = x === n ? 1 : beta(x + 1, n - x).quantile(1 - a);
      return { lower, upper };
    }
    case 'verosimilitud':
      return likelihoodRatioProportion(x, n, z * z);
  }
}

/** Binomial log-likelihood x log p + (n - x) log(1 - p), with 0 log 0 = 0. */
function binomialLogLikelihood(x: number, n: number, p: number): number {
  return (x > 0 ? x * Math.log(p) : 0) + (n - x > 0 ? (n - x) * Math.log(1 - p) : 0);
}

const BISECTION_STEPS = 80;

/**
 * Likelihood ratio interval: the proportions whose log-likelihood is within
 * cutoff / 2 of the maximum, found by bisection on each side of x / n.
 */
export function likelihoodRatioProportion(x: number, n: number, cutoff: number): Interval {
  const hat = x / n;
  const top = binomialLogLikelihood(x, n, hat);
  const inside = (p: number) => top - binomialLogLikelihood(x, n, p) <= cutoff / 2;
  const edge = (from: number, to: number) => {
    if (inside(to)) return to;
    let a = from;
    let b = to;
    for (let k = 0; k < BISECTION_STEPS; k += 1) {
      const m = (a + b) / 2;
      if (inside(m)) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  return { lower: x === 0 ? 0 : edge(hat, 1e-12), upper: x === n ? 1 : edge(hat, 1 - 1e-12) };
}

/**
 * Exact coverage of a proportion interval when the true proportion is p:
 * the sum of binomial probabilities of the counts whose interval contains p.
 */
export function proportionCoverage(
  p: number,
  n: number,
  level: number,
  method: ProportionMethod,
): number {
  const dist = binomial(n, p);
  let total = 0;
  for (let x = 0; x <= n; x += 1) {
    const iv = proportionInterval(x, n, level, method);
    if (iv.lower <= p && p <= iv.upper) total += dist.pmf(x);
  }
  return total;
}

/** Interval for a normal variance based on the chi-square pivot. */
export function varianceInterval(data: readonly number[], level: number): Interval {
  const n = data.length;
  const s2 = variance(data);
  const chi = chiSquare(n - 1);
  const a = (1 - level) / 2;
  return { lower: ((n - 1) * s2) / chi.quantile(1 - a), upper: ((n - 1) * s2) / chi.quantile(a) };
}

/** Welch-Satterthwaite degrees of freedom for two sample variances. */
export function welchDegrees(s1: number, n1: number, s2: number, n2: number): number {
  const a = s1 / n1;
  const b = s2 / n2;
  return (a + b) ** 2 / ((a * a) / (n1 - 1) + (b * b) / (n2 - 1));
}

/** Interval for the difference of two means, pooled or with Welch's correction. */
export function meanDifferenceInterval(
  x: readonly number[],
  y: readonly number[],
  level: number,
  pooled: boolean,
): Interval & { degrees: number } {
  const n1 = x.length;
  const n2 = y.length;
  const d = mean(x) - mean(y);
  const v1 = variance(x);
  const v2 = variance(y);
  if (pooled) {
    const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
    const degrees = n1 + n2 - 2;
    const half = tCritical(level, degrees) * Math.sqrt(sp2 * (1 / n1 + 1 / n2));
    return { lower: d - half, upper: d + half, degrees };
  }
  const degrees = welchDegrees(v1, n1, v2, n2);
  const half = tCritical(level, degrees) * Math.sqrt(v1 / n1 + v2 / n2);
  return { lower: d - half, upper: d + half, degrees };
}

/** Interval for the ratio of two normal variances, sigma1^2 / sigma2^2. */
export function varianceRatioInterval(
  x: readonly number[],
  y: readonly number[],
  level: number,
): Interval {
  const ratio = variance(x) / variance(y);
  const f = fisherF(x.length - 1, y.length - 1);
  const a = (1 - level) / 2;
  return { lower: ratio / f.quantile(1 - a), upper: ratio / f.quantile(a) };
}

/** Prediction interval for one new observation from a normal sample. */
export function predictionInterval(data: readonly number[], level: number): Interval {
  const n = data.length;
  const m = mean(data);
  const half = tCritical(level, n - 1) * Math.sqrt(variance(data) * (1 + 1 / n));
  return { lower: m - half, upper: m + half };
}

/**
 * Two-sided normal tolerance factor k (Howe's approximation): the interval
 * mean plus or minus k s contains a proportion `content` of the population
 * with confidence `level`.
 */
export function toleranceFactor(n: number, content: number, level: number): number {
  const zp = standardNormal.quantile((1 + content) / 2);
  const chi = chiSquare(n - 1).quantile(1 - level);
  return zp * Math.sqrt(((n - 1) * (1 + 1 / n)) / chi);
}
