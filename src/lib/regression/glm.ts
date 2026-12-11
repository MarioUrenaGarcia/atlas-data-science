import { logGamma, standardNormalCdf } from '../distributions/special.ts';
import { inverse, multiply, multiplyVector, transpose, type Matrix, type Vector } from '../linalg/index.ts';

export type FamilyName = 'gaussiana' | 'binomial' | 'poisson' | 'gamma' | 'binomial-negativa';
export type LinkName = 'identidad' | 'logit' | 'probit' | 'log' | 'inversa';

export interface Link {
  name: LinkName;
  /** eta = g(mu). */
  link: (mu: number) => number;
  /** mu = g^(-1)(eta). */
  inverse: (eta: number) => number;
  /** d mu / d eta. */
  derivative: (eta: number) => number;
}

const STANDARD_NORMAL_DENSITY = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
const clampProbability = (p: number) => Math.min(1 - 1e-12, Math.max(1e-12, p));

export const LINKS: Record<LinkName, Link> = {
  identidad: { name: 'identidad', link: (mu) => mu, inverse: (eta) => eta, derivative: () => 1 },
  logit: {
    name: 'logit',
    link: (mu) => Math.log(mu / (1 - mu)),
    inverse: (eta) => (eta >= 0 ? 1 / (1 + Math.exp(-eta)) : Math.exp(eta) / (1 + Math.exp(eta))),
    derivative: (eta) => {
      const p = eta >= 0 ? 1 / (1 + Math.exp(-eta)) : Math.exp(eta) / (1 + Math.exp(eta));
      return p * (1 - p);
    },
  },
  probit: {
    name: 'probit',
    link: (mu) => {
      // Newton iterations on the normal cdf; the links are only evaluated at fitted means.
      let z = 0;
      for (let k = 0; k < 50; k += 1) z -= (standardNormalCdf(z) - mu) / Math.max(1e-300, STANDARD_NORMAL_DENSITY(z));
      return z;
    },
    inverse: (eta) => standardNormalCdf(eta),
    derivative: (eta) => STANDARD_NORMAL_DENSITY(eta),
  },
  log: { name: 'log', link: (mu) => Math.log(mu), inverse: (eta) => Math.exp(eta), derivative: (eta) => Math.exp(eta) },
  inversa: { name: 'inversa', link: (mu) => 1 / mu, inverse: (eta) => 1 / eta, derivative: (eta) => -1 / (eta * eta) },
};

export interface Family {
  name: FamilyName;
  /** Variance function V(mu). */
  variance: (mu: number) => number;
  /** Unit deviance d(y, mu); the deviance is the sum of these times the prior weights. */
  unitDeviance: (y: number, mu: number) => number;
  /** Starting mean from the response, kept inside the valid range. */
  start: (y: number) => number;
  /** Whether the dispersion is fixed at 1 (binomial, Poisson) or estimated. */
  fixedDispersion: boolean;
  defaultLink: LinkName;
}

const ylogy = (y: number, mu: number) => (y > 0 ? y * Math.log(y / mu) : 0);

export function family(name: FamilyName, theta = 1): Family {
  switch (name) {
    case 'gaussiana':
      return { name, variance: () => 1, unitDeviance: (y, mu) => (y - mu) ** 2, start: (y) => y, fixedDispersion: false, defaultLink: 'identidad' };
    case 'binomial':
      return {
        name,
        variance: (mu) => mu * (1 - mu),
        unitDeviance: (y, mu) => 2 * (ylogy(y, clampProbability(mu)) + ylogy(1 - y, 1 - clampProbability(mu))),
        start: (y) => (y + 0.5) / 2,
        fixedDispersion: true,
        defaultLink: 'logit',
      };
    case 'poisson':
      return { name, variance: (mu) => mu, unitDeviance: (y, mu) => 2 * (ylogy(y, mu) - (y - mu)), start: (y) => y + 0.1, fixedDispersion: true, defaultLink: 'log' };
    case 'gamma':
      return {
        name,
        variance: (mu) => mu * mu,
        unitDeviance: (y, mu) => 2 * (-Math.log(y / mu) + (y - mu) / mu),
        start: (y) => Math.max(y, 1e-6),
        fixedDispersion: false,
        defaultLink: 'log',
      };
    case 'binomial-negativa':
      return {
        name,
        variance: (mu) => mu + (mu * mu) / theta,
        unitDeviance: (y, mu) => 2 * (ylogy(y, mu) - (y + theta) * Math.log((y + theta) / (mu + theta))),
        start: (y) => y + 0.1,
        fixedDispersion: true,
        defaultLink: 'log',
      };
  }
}

export interface GlmFit {
  coefficients: Vector;
  /** Linear predictor X b plus the offset. */
  eta: Vector;
  mu: Vector;
  deviance: number;
  nullDeviance: number;
  /** Pearson estimate of the dispersion; 1 for binomial and Poisson. */
  dispersion: number;
  standardErrors: Vector;
  /** Wald z (or t) statistics b / se. */
  zStatistics: Vector;
  iterations: number;
  converged: boolean;
  /** Deviance after each IRLS iteration, to show the convergence. */
  history: number[];
  /** (X^T W X)^(-1) at convergence. */
  covarianceUnscaled: Matrix;
  logLikelihood: number;
  aic: number;
}

export interface GlmOptions {
  link?: LinkName;
  offset?: readonly number[];
  weights?: readonly number[];
  maxIterations?: number;
  tolerance?: number;
  theta?: number;
  /** Skips the intercept only fit behind the null deviance, which itself has no null model to compare with. */
  skipNullDeviance?: boolean;
}

/**
 * Iteratively reweighted least squares. At each step the working response
 * z = eta + (y - mu) / mu'(eta) is regressed on X with weights
 * w = mu'(eta)^2 / V(mu); this is Fisher scoring, and Newton's method for
 * canonical links. The offset enters eta with a fixed coefficient of 1.
 */
export function fitGlm(x: Matrix, y: readonly number[], familyName: FamilyName, options: GlmOptions = {}): GlmFit {
  const fam = family(familyName, options.theta ?? 1);
  const link = LINKS[options.link ?? fam.defaultLink];
  const n = x.length;
  const p = x[0]?.length ?? 0;
  const offset = options.offset ?? Array.from({ length: n }, () => 0);
  const prior = options.weights ?? Array.from({ length: n }, () => 1);
  const maxIterations = options.maxIterations ?? 50;
  const tolerance = options.tolerance ?? 1e-10;
  let mu = y.map((v) => fam.start(v));
  let eta = mu.map((m) => link.link(m));
  let beta: Vector = Array.from({ length: p }, () => 0);
  let deviance = Infinity;
  let covarianceUnscaled: Matrix = [];
  const history: number[] = [];
  let converged = false;
  let iterations = 0;
  for (; iterations < maxIterations; iterations += 1) {
    const d = eta.map((e) => link.derivative(e));
    const z = eta.map((e, i) => e - (offset[i] ?? 0) + ((y[i] ?? 0) - (mu[i] ?? 0)) / (d[i] || 1e-300));
    const w = mu.map((m, i) => ((prior[i] ?? 1) * (d[i] ?? 0) ** 2) / Math.max(1e-300, fam.variance(m)));
    const xtw = transpose(x).map((row) => row.map((v, i) => v * (w[i] ?? 0)));
    const inv = inverse(multiply(xtw, x));
    if (!inv) break;
    covarianceUnscaled = inv;
    beta = multiplyVector(inv, multiplyVector(xtw, z));
    eta = x.map((row, i) => row.reduce((s, v, j) => s + v * (beta[j] ?? 0), 0) + (offset[i] ?? 0));
    mu = eta.map((e) => link.inverse(e));
    const updated = y.reduce((s, v, i) => s + (prior[i] ?? 1) * fam.unitDeviance(v, mu[i] ?? 0), 0);
    history.push(updated);
    if (Math.abs(updated - deviance) < tolerance * (Math.abs(updated) + 0.1)) {
      deviance = updated;
      converged = true;
      iterations += 1;
      break;
    }
    deviance = updated;
  }
  const pearson = y.reduce((s, v, i) => s + ((prior[i] ?? 1) * (v - (mu[i] ?? 0)) ** 2) / Math.max(1e-300, fam.variance(mu[i] ?? 0)), 0);
  const dispersion = fam.fixedDispersion ? 1 : pearson / Math.max(1, n - p);
  const standardErrors = beta.map((_, j) => Math.sqrt(Math.max(0, dispersion * (covarianceUnscaled[j]?.[j] ?? NaN))));
  const nullDeviance = options.skipNullDeviance ? NaN : nullModelDeviance(y, fam, link, offset, prior);
  const logLikelihood = glmLogLikelihood(y, mu, fam, dispersion, options.theta ?? 1);
  const k = p + (fam.fixedDispersion ? 0 : 1);
  return {
    coefficients: beta,
    eta,
    mu,
    deviance,
    nullDeviance,
    dispersion,
    standardErrors,
    zStatistics: beta.map((b, j) => b / (standardErrors[j] ?? NaN)),
    iterations,
    converged,
    history,
    covarianceUnscaled,
    logLikelihood,
    aic: -2 * logLikelihood + 2 * k,
  };
}

/** Deviance of the model with only an intercept (and the offset). */
function nullModelDeviance(y: readonly number[], fam: Family, link: Link, offset: readonly number[], prior: readonly number[]): number {
  const hasOffset = offset.some((o) => o !== 0);
  if (!hasOffset) {
    const total = prior.reduce((s, w) => s + w, 0);
    const m = y.reduce((s, v, i) => s + (prior[i] ?? 1) * v, 0) / total;
    return y.reduce((s, v, i) => s + (prior[i] ?? 1) * fam.unitDeviance(v, m), 0);
  }
  // With an offset the intercept only model needs its own fit.
  const ones = y.map(() => [1]);
  return fitGlm(ones, y, fam.name, { link: link.name, offset, weights: prior, maxIterations: 50, skipNullDeviance: true }).deviance;
}

/** Log likelihood of the fitted means under the family, for AIC and pseudo R squared. */
export function glmLogLikelihood(y: readonly number[], mu: readonly number[], fam: Family, dispersion: number, theta = 1): number {
  return y.reduce((s, v, i) => {
    const m = mu[i] ?? 0;
    switch (fam.name) {
      case 'gaussiana':
        return s - 0.5 * (Math.log(2 * Math.PI * dispersion) + (v - m) ** 2 / dispersion);
      case 'binomial':
        return s + v * Math.log(clampProbability(m)) + (1 - v) * Math.log(1 - clampProbability(m));
      case 'poisson':
        return s + v * Math.log(Math.max(1e-300, m)) - m - logGamma(v + 1);
      case 'gamma': {
        const shape = 1 / dispersion;
        return s + shape * Math.log(shape / m) + (shape - 1) * Math.log(v) - (shape * v) / m - logGamma(shape);
      }
      case 'binomial-negativa':
        return (
          s +
          logGamma(v + theta) -
          logGamma(theta) -
          logGamma(v + 1) +
          theta * Math.log(theta / (theta + m)) +
          v * Math.log(Math.max(1e-300, m) / (theta + m))
        );
    }
  }, 0);
}

/** McFadden's pseudo R squared 1 - logL(model) / logL(null). */
export function mcFaddenR2(model: number, nullLogLikelihood: number): number {
  return 1 - model / nullLogLikelihood;
}

/** Deviance based pseudo R squared 1 - D / D_null, the share of null deviance explained. */
export function devianceR2(fit: GlmFit): number {
  return fit.nullDeviance > 0 ? 1 - fit.deviance / fit.nullDeviance : 0;
}

/**
 * Maximum likelihood theta of the negative binomial for fixed means, by
 * Newton steps on the score of the log likelihood in theta.
 */
export function estimateTheta(y: readonly number[], mu: readonly number[], start = 1): number {
  const digamma = (x: number) => {
    let result = 0;
    let z = x;
    while (z < 6) {
      result -= 1 / z;
      z += 1;
    }
    const f = 1 / (z * z);
    return result + Math.log(z) - 0.5 / z - f * (1 / 12 - f * (1 / 120 - f / 252));
  };
  const trigamma = (x: number) => {
    let result = 0;
    let z = x;
    while (z < 6) {
      result += 1 / (z * z);
      z += 1;
    }
    const f = 1 / (z * z);
    return result + 1 / z + f / 2 + (f / z) * (1 / 6 - f * (1 / 30 - f / 42));
  };
  let theta = start;
  for (let k = 0; k < 100; k += 1) {
    let score = 0;
    let info = 0;
    y.forEach((v, i) => {
      const m = mu[i] ?? 0;
      score += digamma(v + theta) - digamma(theta) + Math.log(theta) + 1 - Math.log(theta + m) - (v + theta) / (theta + m);
      info += -trigamma(v + theta) + trigamma(theta) - 1 / theta + 2 / (theta + m) - (v + theta) / (theta + m) ** 2;
    });
    const next = Math.max(1e-4, theta + score / info);
    if (Math.abs(next - theta) < 1e-9 * theta) return next;
    theta = next;
  }
  return theta;
}

/** Alternates IRLS for the coefficients and Newton for theta until both settle. */
export function fitNegativeBinomial(x: Matrix, y: readonly number[], options: Omit<GlmOptions, 'theta'> = {}): GlmFit & { theta: number } {
  let theta = 1;
  let fit = fitGlm(x, y, 'binomial-negativa', { ...options, theta });
  for (let round = 0; round < 50; round += 1) {
    const next = estimateTheta(y, fit.mu, theta);
    fit = fitGlm(x, y, 'binomial-negativa', { ...options, theta: next });
    if (Math.abs(next - theta) < 1e-7 * theta) {
      theta = next;
      break;
    }
    theta = next;
  }
  return { ...fit, theta };
}

/** Pearson dispersion statistic sum (y - mu)^2 / mu / (n - p) of a Poisson fit; well above 1 signals overdispersion. */
export function poissonDispersion(y: readonly number[], mu: readonly number[], p: number): number {
  return y.reduce((s, v, i) => s + (v - (mu[i] ?? 0)) ** 2 / Math.max(1e-300, mu[i] ?? 0), 0) / Math.max(1, y.length - p);
}

/**
 * Detects complete separation in a binary response: a direction in which
 * the fitted coefficients grow without bound shows as IRLS iterations with
 * a deviance going to zero and exploding standard errors.
 */
export function separationSignal(fit: GlmFit): boolean {
  const maxSe = Math.max(...fit.standardErrors.filter(Number.isFinite));
  return fit.deviance < 1e-6 || maxSe > 1e3;
}

export interface ZeroInflatedFit {
  /** Probability of a structural zero. */
  pi: number;
  /** Poisson coefficients of the count part. */
  coefficients: Vector;
  mu: Vector;
  logLikelihood: number;
  iterations: number;
}

/**
 * Zero inflated Poisson with a constant inflation probability, by EM: the
 * E step gives each observed zero its probability of being structural,
 * the M step updates pi as their mean and refits the Poisson part with
 * weights 1 - that probability on the zeros.
 */
export function fitZeroInflatedPoisson(x: Matrix, y: readonly number[], maxIterations = 200): ZeroInflatedFit {
  let pi = Math.max(0.01, y.filter((v) => v === 0).length / y.length / 2);
  let fit = fitGlm(x, y, 'poisson');
  let previous = -Infinity;
  let iterations = 0;
  let logLikelihood = -Infinity;
  for (; iterations < maxIterations; iterations += 1) {
    const structural = y.map((v, i) => (v === 0 ? pi / (pi + (1 - pi) * Math.exp(-(fit.mu[i] ?? 0))) : 0));
    pi = structural.reduce((s, z) => s + z, 0) / y.length;
    fit = fitGlm(x, y, 'poisson', { weights: structural.map((z) => 1 - z) });
    logLikelihood = y.reduce((s, v, i) => {
      const m = fit.mu[i] ?? 0;
      return s + (v === 0 ? Math.log(pi + (1 - pi) * Math.exp(-m)) : Math.log(1 - pi) + v * Math.log(m) - m - logGamma(v + 1));
    }, 0);
    if (Math.abs(logLikelihood - previous) < 1e-10) {
      iterations += 1;
      break;
    }
    previous = logLikelihood;
  }
  return { pi, coefficients: fit.coefficients, mu: fit.mu, logLikelihood, iterations };
}

/**
 * Hurdle model with a constant probability of crossing the hurdle and a
 * zero truncated Poisson for the positive counts, fitted by maximizing the
 * truncated likelihood in log mu with Newton steps.
 */
export function fitHurdlePoisson(y: readonly number[]): { crossProbability: number; lambda: number; logLikelihood: number } {
  const positives = y.filter((v) => v > 0);
  const crossProbability = positives.length / y.length;
  const mean = positives.reduce((s, v) => s + v, 0) / Math.max(1, positives.length);
  // The truncated Poisson mean lambda / (1 - e^(-lambda)) must equal the mean of the positives.
  let lambda = Math.max(1e-6, mean - 1 + 1e-3);
  for (let k = 0; k < 100; k += 1) {
    const e = Math.exp(-lambda);
    const g = lambda / (1 - e) - mean;
    const dg = (1 - e - lambda * e) / (1 - e) ** 2;
    const next = Math.max(1e-9, lambda - g / dg);
    if (Math.abs(next - lambda) < 1e-12) break;
    lambda = next;
  }
  const logLikelihood =
    (y.length - positives.length) * Math.log(Math.max(1e-300, 1 - crossProbability)) +
    positives.reduce((s, v) => s + Math.log(crossProbability) + v * Math.log(lambda) - lambda - logGamma(v + 1) - Math.log(1 - Math.exp(-lambda)), 0);
  return { crossProbability, lambda, logLikelihood };
}

/**
 * Multinomial logistic regression with the first class as reference, by
 * gradient ascent on the log likelihood; returns K - 1 coefficient vectors.
 */
export function fitMultinomial(x: Matrix, labels: readonly number[], classes: number, steps = 2000, rate = 0.5): Vector[] {
  const n = x.length;
  const p = x[0]?.length ?? 0;
  let w: Vector[] = Array.from({ length: classes - 1 }, () => Array.from({ length: p }, () => 0));
  for (let t = 0; t < steps; t += 1) {
    const grad = w.map(() => Array.from({ length: p }, () => 0));
    x.forEach((row, i) => {
      const probs = multinomialProbabilities(w, row);
      for (let k = 1; k < classes; k += 1) {
        const error = (labels[i] === k ? 1 : 0) - (probs[k] ?? 0);
        row.forEach((v, j) => {
          (grad[k - 1] as number[])[j] = (grad[k - 1]?.[j] ?? 0) + error * v;
        });
      }
    });
    w = w.map((coef, k) => coef.map((c, j) => c + (rate * (grad[k]?.[j] ?? 0)) / n));
  }
  return w;
}

export function multinomialProbabilities(w: readonly Vector[], row: readonly number[]): number[] {
  const scores = [0, ...w.map((coef) => row.reduce((s, v, j) => s + v * (coef[j] ?? 0), 0))];
  const top = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - top));
  const total = exps.reduce((s, e) => s + e, 0);
  return exps.map((e) => e / total);
}

/**
 * Proportional odds model logit P(Y <= k) = alpha_k - x b for ordered
 * categories 0..K-1, fitted by gradient ascent with the cut points kept
 * increasing through a cumulative parametrization.
 */
export function fitOrdinal(x: readonly number[], labels: readonly number[], classes: number, steps = 4000, rate = 0.05): { cutpoints: number[]; slope: number } {
  let raw: number[] = Array.from({ length: classes - 1 }, (_, k) => (k === 0 ? -1 : 0.5));
  let slope = 0;
  const sig = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
  const cuts = () => raw.reduce<number[]>((acc, r, k) => [...acc, k === 0 ? r : (acc[k - 1] ?? 0) + Math.exp(r)], []);
  for (let t = 0; t < steps; t += 1) {
    const alpha = cuts();
    const gradAlpha = alpha.map(() => 0);
    let gradSlope = 0;
    x.forEach((v, i) => {
      const k = labels[i] ?? 0;
      const upper = k < classes - 1 ? sig((alpha[k] ?? 0) - slope * v) : 1;
      const lower = k > 0 ? sig((alpha[k - 1] ?? 0) - slope * v) : 0;
      const prob = Math.max(1e-12, upper - lower);
      const dUpper = k < classes - 1 ? upper * (1 - upper) : 0;
      const dLower = k > 0 ? lower * (1 - lower) : 0;
      if (k < classes - 1) gradAlpha[k] = (gradAlpha[k] ?? 0) + dUpper / prob;
      if (k > 0) gradAlpha[k - 1] = (gradAlpha[k - 1] ?? 0) - dLower / prob;
      gradSlope += (-v * dUpper + v * dLower) / prob;
    });
    // Chain rule from the cut points to the cumulative parametrization.
    const gradRaw = raw.map((r, k) => {
      const tail = gradAlpha.slice(k).reduce((s, g) => s + g, 0);
      return k === 0 ? tail : tail * Math.exp(r);
    });
    raw = raw.map((r, k) => r + (rate * (gradRaw[k] ?? 0)) / x.length);
    slope += (rate * gradSlope) / x.length;
  }
  return { cutpoints: cuts(), slope };
}
