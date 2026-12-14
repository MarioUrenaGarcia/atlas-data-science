/**
 * Prior choice for a proportion and for a normal scale: densities induced on
 * the log-odds scale, Jeffreys' prior, posteriors on a grid under arbitrary
 * priors, the area of an unnormalized posterior over growing windows, the
 * posterior of a normal standard deviation under the priors 1/sigma and
 * 1/sigma^2, and fitting a beta prior to two elicited quantiles.
 */
import { beta, chiSquare } from '../distributions/index.ts';

export const sigmoid = (theta: number) => 1 / (1 + Math.exp(-theta));
export const logit = (p: number) => Math.log(p / (1 - p));

/** Density of theta = logit(p) when p ~ Beta(a, b): f(sigmoid(theta)) p (1 - p). */
export function betaOnLogit(a: number, b: number): (theta: number) => number {
  const d = beta(a, b);
  return (theta) => {
    const p = sigmoid(theta);
    return d.pdf(p) * p * (1 - p);
  };
}

/** Square root of the Fisher information of one Bernoulli trial in p, normalized: the Beta(1/2, 1/2) density. */
export function jeffreysBernoulli(p: number): number {
  return p <= 0 || p >= 1 ? 0 : 1 / (Math.PI * Math.sqrt(p * (1 - p)));
}

/** Jeffreys' prior written directly on the log-odds: sqrt(I(theta)) / pi = sqrt(p (1 - p)) / pi. */
export function jeffreysOnLogit(theta: number): number {
  const p = sigmoid(theta);
  return Math.sqrt(p * (1 - p)) / Math.PI;
}

/** Log of the binomial kernel p^x (1 - p)^(n - x) at p = sigmoid(theta), computed stably. */
export function logitLogLikelihood(theta: number, x: number, n: number): number {
  // log sigmoid(t) = -log(1 + e^-t); log(1 - sigmoid(t)) = -log(1 + e^t).
  const softplus = (t: number) => (t > 0 ? t + Math.log1p(Math.exp(-t)) : Math.log1p(Math.exp(t)));
  return -x * softplus(-theta) - (n - x) * softplus(theta);
}

/** Equally spaced grid on [lo, hi]. */
export function grid(lo: number, hi: number, size: number): number[] {
  return Array.from({ length: size }, (_, i) => lo + ((hi - lo) * i) / (size - 1));
}

/** Trapezoid rule on an equally spaced grid. */
export function trapezoid(xs: readonly number[], ys: readonly number[]): number {
  let total = 0;
  for (let i = 1; i < xs.length; i += 1) {
    total += (((ys[i] ?? 0) + (ys[i - 1] ?? 0)) / 2) * ((xs[i] ?? 0) - (xs[i - 1] ?? 0));
  }
  return total;
}

/**
 * Area of the unnormalized posterior under a flat prior on the log-odds,
 * p^x (1 - p)^(n - x) d theta, over the window [-limit, limit]. It converges
 * as the window grows when 0 < x < n and grows without bound otherwise.
 */
export function flatLogitArea(x: number, n: number, limit: number, steps = 2000): number {
  const xs = grid(-limit, limit, steps + 1);
  return trapezoid(
    xs,
    xs.map((t) => Math.exp(logitLogLikelihood(t, x, n))),
  );
}

/**
 * Marginal posterior of a normal standard deviation sigma after n data with
 * sum of squares ss, under the prior p(mu, sigma) proportional to
 * sigma^(-power). Then ss / sigma^2 follows a chi-square with n + power - 2
 * degrees of freedom: power 1 is the reference prior, power 2 the joint
 * Jeffreys prior.
 */
export function sigmaPosterior(
  ss: number,
  n: number,
  power: number,
): {
  degrees: number;
  pdf: (sigma: number) => number;
  interval: (level: number) => [number, number];
} {
  const degrees = n + power - 2;
  const chi = chiSquare(degrees);
  return {
    degrees,
    pdf: (sigma) => (sigma <= 0 ? 0 : (chi.pdf(ss / sigma ** 2) * 2 * ss) / sigma ** 3),
    interval: (level) => {
      const tail = (1 - level) / 2;
      return [Math.sqrt(ss / chi.quantile(1 - tail)), Math.sqrt(ss / chi.quantile(tail))];
    },
  };
}

export interface ElicitStep {
  a: number;
  b: number;
  /** Quantile reached at the upper probability with these parameters. */
  upper: number;
}

const MIN_CONCENTRATION = 0.05;
const MAX_CONCENTRATION = 2000;

/** Beta with the given median and concentration a + b, found by bisection on the mean. */
function betaWithMedian(median: number, concentration: number): { a: number; b: number } {
  let lo = 1e-6;
  let hi = 1 - 1e-6;
  for (let i = 0; i < 60; i += 1) {
    const mean = (lo + hi) / 2;
    const m = beta(mean * concentration, (1 - mean) * concentration).quantile(0.5);
    if (m < median) lo = mean;
    else hi = mean;
  }
  const mean = (lo + hi) / 2;
  return { a: mean * concentration, b: (1 - mean) * concentration };
}

/**
 * Fits Beta(a, b) to an elicited median and an upper quantile at probability
 * `probability`, by bisection on the logarithm of the concentration a + b
 * (more concentration pulls the upper quantile toward the median). Returns
 * every bisection step so the search can be shown.
 */
export function elicitBeta(
  median: number,
  upper: number,
  probability: number,
  iterations = 24,
): ElicitStep[] {
  let lo = Math.log(MIN_CONCENTRATION);
  let hi = Math.log(MAX_CONCENTRATION);
  const steps: ElicitStep[] = [];
  for (let i = 0; i < iterations; i += 1) {
    const c = Math.exp((lo + hi) / 2);
    const { a, b } = betaWithMedian(median, c);
    const reached = beta(a, b).quantile(probability);
    steps.push({ a, b, upper: reached });
    if (reached > upper) lo = Math.log(c);
    else hi = Math.log(c);
  }
  return steps;
}
