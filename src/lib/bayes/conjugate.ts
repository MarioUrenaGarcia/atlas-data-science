/**
 * Conjugate Bayesian models in closed form: posterior hyperparameters,
 * marginal likelihood (evidence) and predictive distributions for the
 * beta-binomial, gamma-Poisson, normal-normal, Dirichlet-multinomial and
 * normal-inverse-gamma models.
 */
import { beta, gamma, inverseGamma, normal, studentT } from '../distributions/index.ts';
import type { ContinuousDistribution } from '../distributions/types.ts';
import { logBeta, logChoose, logGamma } from '../distributions/special.ts';

/* ------------------------------------------------------------------ */
/* Beta-binomial                                                       */
/* ------------------------------------------------------------------ */

export interface BetaPrior {
  a: number;
  b: number;
}

/** Beta(a, b) prior and k successes in n trials give Beta(a + k, b + n - k). */
export function betaBinomialPosterior(
  prior: BetaPrior,
  successes: number,
  trials: number,
): BetaPrior {
  return { a: prior.a + successes, b: prior.b + trials - successes };
}

/** Log evidence P(k | n) = C(n, k) B(a + k, b + n - k) / B(a, b). */
export function betaBinomialLogEvidence(
  prior: BetaPrior,
  successes: number,
  trials: number,
): number {
  return (
    logChoose(trials, successes) +
    logBeta(prior.a + successes, prior.b + trials - successes) -
    logBeta(prior.a, prior.b)
  );
}

/** Predictive probability of k successes in m new trials under a Beta(a, b) belief. */
export function betaBinomialPredictive(state: BetaPrior, m: number, k: number): number {
  return Math.exp(
    logChoose(m, k) + logBeta(state.a + k, state.b + m - k) - logBeta(state.a, state.b),
  );
}

export const betaDistribution = (state: BetaPrior): ContinuousDistribution =>
  beta(state.a, state.b);

/* ------------------------------------------------------------------ */
/* Gamma-Poisson                                                       */
/* ------------------------------------------------------------------ */

export interface GammaPrior {
  /** Shape. */
  a: number;
  /** Rate. */
  b: number;
}

/** Gamma(a, b) prior and Poisson counts give Gamma(a + sum, b + n). */
export function gammaPoissonPosterior(prior: GammaPrior, counts: readonly number[]): GammaPrior {
  const total = counts.reduce((s, c) => s + c, 0);
  return { a: prior.a + total, b: prior.b + counts.length };
}

/** Log evidence of Poisson counts under a Gamma(a, b) prior on the rate. */
export function gammaPoissonLogEvidence(prior: GammaPrior, counts: readonly number[]): number {
  const post = gammaPoissonPosterior(prior, counts);
  const factorials = counts.reduce((s, c) => s + logGamma(c + 1), 0);
  return (
    prior.a * Math.log(prior.b) -
    logGamma(prior.a) +
    logGamma(post.a) -
    post.a * Math.log(post.b) -
    factorials
  );
}

/**
 * Predictive probability of a new count k: negative binomial with r = a and
 * success probability b / (b + 1).
 */
export function gammaPoissonPredictive(state: GammaPrior, k: number): number {
  const p = state.b / (state.b + 1);
  return Math.exp(
    logGamma(state.a + k) -
      logGamma(state.a) -
      logGamma(k + 1) +
      state.a * Math.log(p) +
      k * Math.log(1 - p),
  );
}

export const gammaDistribution = (state: GammaPrior): ContinuousDistribution =>
  gamma(state.a, state.b);

/* ------------------------------------------------------------------ */
/* Normal-normal with known variance                                   */
/* ------------------------------------------------------------------ */

export interface NormalPrior {
  mean: number;
  variance: number;
}

/**
 * Normal prior on the mean and data with known variance sigma2: precisions
 * add and the posterior mean is the precision-weighted average.
 */
export function normalNormalPosterior(
  prior: NormalPrior,
  data: readonly number[],
  sigma2: number,
): NormalPrior {
  const n = data.length;
  const total = data.reduce((s, x) => s + x, 0);
  const precision = 1 / prior.variance + n / sigma2;
  return {
    mean: (prior.mean / prior.variance + total / sigma2) / precision,
    variance: 1 / precision,
  };
}

/** Weight of the data in the posterior mean: n tau2 / (n tau2 + sigma2). */
export function normalNormalShrinkage(prior: NormalPrior, n: number, sigma2: number): number {
  return (n * prior.variance) / (n * prior.variance + sigma2);
}

/** Predictive of one new observation: N(mean, variance + sigma2). */
export function normalNormalPredictive(state: NormalPrior, sigma2: number): ContinuousDistribution {
  return normal(state.mean, Math.sqrt(state.variance + sigma2));
}

/** Log evidence of the data: marginally they are jointly normal with covariance sigma2 I + tau2 11'. */
export function normalNormalLogEvidence(
  prior: NormalPrior,
  data: readonly number[],
  sigma2: number,
): number {
  const n = data.length;
  if (n === 0) return 0;
  const mean = data.reduce((s, x) => s + x, 0) / n;
  const ss = data.reduce((s, x) => s + (x - mean) ** 2, 0);
  const tau2 = prior.variance;
  // Determinant and quadratic form of sigma2 I + tau2 11' by the matrix determinant lemma.
  const logDet = (n - 1) * Math.log(sigma2) + Math.log(sigma2 + n * tau2);
  const quad = ss / sigma2 + (n * (mean - prior.mean) ** 2) / (sigma2 + n * tau2);
  return -0.5 * (n * Math.log(2 * Math.PI) + logDet + quad);
}

/* ------------------------------------------------------------------ */
/* Dirichlet-multinomial                                               */
/* ------------------------------------------------------------------ */

/** Dirichlet(alpha) prior and category counts give Dirichlet(alpha + counts). */
export function dirichletPosterior(alpha: readonly number[], counts: readonly number[]): number[] {
  return alpha.map((a, i) => a + (counts[i] ?? 0));
}

/** Posterior means of the category probabilities. */
export function dirichletMeans(alpha: readonly number[]): number[] {
  const total = alpha.reduce((s, a) => s + a, 0);
  return alpha.map((a) => a / total);
}

/** Log evidence of an ordered sequence with the given counts (without the multinomial coefficient). */
export function dirichletLogEvidence(alpha: readonly number[], counts: readonly number[]): number {
  const a0 = alpha.reduce((s, a) => s + a, 0);
  const n = counts.reduce((s, c) => s + c, 0);
  return (
    logGamma(a0) -
    logGamma(a0 + n) +
    alpha.reduce((s, a, i) => s + logGamma(a + (counts[i] ?? 0)) - logGamma(a), 0)
  );
}

/* ------------------------------------------------------------------ */
/* Normal with unknown mean and variance (normal-inverse-gamma)        */
/* ------------------------------------------------------------------ */

export interface NormalInverseGamma {
  /** Prior mean of mu. */
  mu: number;
  /** Prior pseudo sample size for mu. */
  kappa: number;
  /** Shape of the inverse gamma on sigma2. */
  alpha: number;
  /** Scale of the inverse gamma on sigma2. */
  beta: number;
}

/** Posterior of (mu, sigma2) after normal data. */
export function nigPosterior(
  prior: NormalInverseGamma,
  data: readonly number[],
): NormalInverseGamma {
  const n = data.length;
  if (n === 0) return { ...prior };
  const mean = data.reduce((s, x) => s + x, 0) / n;
  const ss = data.reduce((s, x) => s + (x - mean) ** 2, 0);
  const kappa = prior.kappa + n;
  return {
    mu: (prior.kappa * prior.mu + n * mean) / kappa,
    kappa,
    alpha: prior.alpha + n / 2,
    beta: prior.beta + ss / 2 + (prior.kappa * n * (mean - prior.mu) ** 2) / (2 * kappa),
  };
}

/** Marginal posterior of sigma2: inverse gamma. */
export const nigVariance = (s: NormalInverseGamma): ContinuousDistribution =>
  inverseGamma(s.alpha, s.beta);

/** Marginal posterior of mu: Student t with 2 alpha degrees, location mu and scale sqrt(beta / (alpha kappa)). */
export function nigMean(s: NormalInverseGamma): {
  degrees: number;
  location: number;
  scale: number;
  pdf: (x: number) => number;
} {
  const degrees = 2 * s.alpha;
  const scale = Math.sqrt(s.beta / (s.alpha * s.kappa));
  const t = studentT(degrees);
  return { degrees, location: s.mu, scale, pdf: (x) => t.pdf((x - s.mu) / scale) / scale };
}

/** Joint density of (mu, sigma2) under a normal-inverse-gamma. */
export function nigDensity(s: NormalInverseGamma, mu: number, sigma2: number): number {
  if (sigma2 <= 0) return 0;
  return (
    inverseGamma(s.alpha, s.beta).pdf(sigma2) * normal(s.mu, Math.sqrt(sigma2 / s.kappa)).pdf(mu)
  );
}
