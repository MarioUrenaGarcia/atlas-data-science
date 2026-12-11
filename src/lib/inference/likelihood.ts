import { mean, sum, variance } from '../stats/index.ts';
import type { Random } from '../random/index.ts';

export type ModelId = 'bernoulli' | 'poisson' | 'normal-media' | 'exponencial';

export interface Model {
  id: ModelId;
  /** Parameter in LaTeX. */
  parameter: string;
  /** Range of the parameter shown in plots. */
  domain: [number, number];
  logLikelihood(data: readonly number[], theta: number): number;
  score(data: readonly number[], theta: number): number;
  /** Observed information, minus the second derivative of the log-likelihood. */
  observedInformation(data: readonly number[], theta: number): number;
  /** Fisher information of one observation. */
  fisherInformation(theta: number): number;
  mle(data: readonly number[]): number;
  sample(theta: number, random: Random): number;
}

/** Known standard deviation of the normal model. */
export const NORMAL_SIGMA = 1;

const total = (data: readonly number[]) => sum(data);

export const MODELS: Record<ModelId, Model> = {
  bernoulli: {
    id: 'bernoulli',
    parameter: 'p',
    domain: [0.001, 0.999],
    logLikelihood: (d, p) => total(d) * Math.log(p) + (d.length - total(d)) * Math.log(1 - p),
    score: (d, p) => total(d) / p - (d.length - total(d)) / (1 - p),
    observedInformation: (d, p) => total(d) / p ** 2 + (d.length - total(d)) / (1 - p) ** 2,
    fisherInformation: (p) => 1 / (p * (1 - p)),
    mle: (d) => mean(d),
    sample: (p, r) => (r.uniform(0, 1) < p ? 1 : 0),
  },
  poisson: {
    id: 'poisson',
    parameter: '\\lambda',
    domain: [0.01, 8],
    logLikelihood: (d, l) => total(d) * Math.log(l) - d.length * l,
    score: (d, l) => total(d) / l - d.length,
    observedInformation: (d, l) => total(d) / l ** 2,
    fisherInformation: (l) => 1 / l,
    mle: (d) => mean(d),
    sample: (l, r) => r.poisson(l),
  },
  'normal-media': {
    id: 'normal-media',
    parameter: '\\mu',
    domain: [-4, 6],
    logLikelihood: (d, mu) => -sum(d.map((x) => (x - mu) ** 2)) / (2 * NORMAL_SIGMA ** 2),
    score: (d, mu) => sum(d.map((x) => x - mu)) / NORMAL_SIGMA ** 2,
    observedInformation: (d) => d.length / NORMAL_SIGMA ** 2,
    fisherInformation: () => 1 / NORMAL_SIGMA ** 2,
    mle: (d) => mean(d),
    sample: (mu, r) => r.normal(mu, NORMAL_SIGMA),
  },
  exponencial: {
    id: 'exponencial',
    parameter: '\\lambda',
    domain: [0.01, 6],
    logLikelihood: (d, l) => d.length * Math.log(l) - l * total(d),
    score: (d, l) => d.length / l - total(d),
    observedInformation: (d, l) => d.length / l ** 2,
    fisherInformation: (l) => 1 / l ** 2,
    mle: (d) => 1 / mean(d),
    sample: (l, r) => r.exponential(l),
  },
};

/** Cramér-Rao lower bound for unbiased estimators of theta from n observations. */
export function cramerRaoBound(model: Model, theta: number, n: number): number {
  return 1 / (n * model.fisherInformation(theta));
}

/** Method of moments for a gamma distribution with shape alpha and rate beta. */
export function gammaMethodOfMoments(data: readonly number[]): { alpha: number; beta: number } {
  const m = mean(data);
  const v = variance(data, true);
  return { alpha: (m * m) / v, beta: m / v };
}

/** Log-likelihood of a Cauchy location with unit scale. */
export function cauchyLogLikelihood(data: readonly number[], theta: number): number {
  return -sum(data.map((x) => Math.log(1 + (x - theta) ** 2)));
}

/** First and second derivatives of the Cauchy location log-likelihood. */
export function cauchyDerivatives(
  data: readonly number[],
  theta: number,
): { d1: number; d2: number } {
  let d1 = 0;
  let d2 = 0;
  for (const x of data) {
    const u = x - theta;
    const den = 1 + u * u;
    d1 += (2 * u) / den;
    d2 += (2 * (u * u - 1)) / (den * den);
  }
  return { d1, d2 };
}

/** One Newton-Raphson step theta - l'(theta) / l''(theta) for the Cauchy location. */
export function newtonStep(data: readonly number[], theta: number): number {
  const { d1, d2 } = cauchyDerivatives(data, theta);
  return d2 === 0 ? theta : theta - d1 / d2;
}

export interface MixtureState {
  weight: number;
  mu1: number;
  mu2: number;
  sigma1: number;
  sigma2: number;
}

const normalPdf = (x: number, mu: number, sigma: number) =>
  Math.exp(-(((x - mu) / sigma) ** 2) / 2) / (sigma * Math.sqrt(2 * Math.PI));

/** Log-likelihood of a two-component normal mixture. */
export function mixtureLogLikelihood(data: readonly number[], s: MixtureState): number {
  return sum(
    data.map((x) =>
      Math.log(
        s.weight * normalPdf(x, s.mu1, s.sigma1) + (1 - s.weight) * normalPdf(x, s.mu2, s.sigma2),
      ),
    ),
  );
}

/** Responsibilities of the first component for each observation (the E step). */
export function responsibilities(data: readonly number[], s: MixtureState): number[] {
  return data.map((x) => {
    const a = s.weight * normalPdf(x, s.mu1, s.sigma1);
    const b = (1 - s.weight) * normalPdf(x, s.mu2, s.sigma2);
    return a / (a + b);
  });
}

/**
 * One iteration of the EM algorithm for a two-component normal mixture:
 * the E step weighs each point by the posterior probability of each
 * component and the M step refits weights, means and deviations by those
 * weights. The log-likelihood never decreases from one iteration to the next.
 */
export function emStep(data: readonly number[], s: MixtureState): MixtureState {
  const r = responsibilities(data, s);
  const n1 = sum(r);
  const n2 = data.length - n1;
  const mu1 = sum(data.map((x, i) => (r[i] ?? 0) * x)) / n1;
  const mu2 = sum(data.map((x, i) => (1 - (r[i] ?? 0)) * x)) / n2;
  const v1 = sum(data.map((x, i) => (r[i] ?? 0) * (x - mu1) ** 2)) / n1;
  const v2 = sum(data.map((x, i) => (1 - (r[i] ?? 0)) * (x - mu2) ** 2)) / n2;
  const floor = 1e-3;
  return {
    weight: n1 / data.length,
    mu1,
    mu2,
    sigma1: Math.sqrt(Math.max(v1, floor)),
    sigma2: Math.sqrt(Math.max(v2, floor)),
  };
}
