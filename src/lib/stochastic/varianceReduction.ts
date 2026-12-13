import { normal } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';

/**
 * Monte Carlo estimators of theta = E[f(U)], U uniform on (0, 1), with and
 * without variance reduction, plus their exact variances computed by
 * numerical integration so that simulated variances can be checked.
 */

export const INTEGRAND_IDS = [
  'exponencial',
  'cuarto-de-circulo',
  'logaritmo',
  'simetrica',
  'opcion',
] as const;
export type IntegrandId = (typeof INTEGRAND_IDS)[number];

export interface Integrand {
  id: IntegrandId;
  /** Function on (0, 1). */
  f: (u: number) => number;
  /** Exact value of the integral of f over (0, 1). */
  exact: number;
  /** Control variable g with known mean, for control variates. */
  control: { g: (u: number) => number; mean: number; tex: string };
  tex: string;
  exactTex: string;
}

const STANDARD_NORMAL = normal(0, 1);

/** European call priced by Black-Scholes, the exact value of the 'opcion' integrand. */
export const OPTION = { s0: 100, strike: 110, rate: 0.05, sigma: 0.3, maturity: 1 } as const;

function optionTerminal(u: number): number {
  const { s0, rate, sigma, maturity } = OPTION;
  const z = STANDARD_NORMAL.quantile(u);
  return s0 * Math.exp((rate - (sigma * sigma) / 2) * maturity + sigma * Math.sqrt(maturity) * z);
}

export function blackScholesCall(
  s0: number,
  strike: number,
  rate: number,
  sigma: number,
  maturity: number,
): number {
  const d1 =
    (Math.log(s0 / strike) + (rate + (sigma * sigma) / 2) * maturity) / (sigma * Math.sqrt(maturity));
  const d2 = d1 - sigma * Math.sqrt(maturity);
  return s0 * STANDARD_NORMAL.cdf(d1) - strike * Math.exp(-rate * maturity) * STANDARD_NORMAL.cdf(d2);
}

export function integrand(id: IntegrandId): Integrand {
  switch (id) {
    case 'exponencial':
      return {
        id,
        f: (u) => Math.exp(u),
        exact: Math.E - 1,
        control: { g: (u) => u, mean: 0.5, tex: 'U' },
        tex: 'e^{u}',
        exactTex: 'e - 1',
      };
    case 'cuarto-de-circulo':
      return {
        id,
        f: (u) => 4 * Math.sqrt(Math.max(0, 1 - u * u)),
        exact: Math.PI,
        control: { g: (u) => 4 * (1 - u * u), mean: 8 / 3, tex: '4(1 - U^2)' },
        tex: '4\\sqrt{1 - u^2}',
        exactTex: '\\pi',
      };
    case 'logaritmo':
      return {
        id,
        f: (u) => 1 / (1 + u),
        exact: Math.LN2,
        control: { g: (u) => 1 - u / 2, mean: 0.75, tex: '1 - U/2' },
        tex: '\\frac{1}{1 + u}',
        exactTex: '\\log 2',
      };
    case 'simetrica':
      return {
        id,
        f: (u) => 6 * u * (1 - u),
        exact: 1,
        control: { g: (u) => u, mean: 0.5, tex: 'U' },
        tex: '6u(1 - u)',
        exactTex: '1',
      };
    case 'opcion': {
      const { s0, strike, rate, sigma, maturity } = OPTION;
      const discount = Math.exp(-rate * maturity);
      return {
        id,
        f: (u) => discount * Math.max(0, optionTerminal(u) - strike),
        exact: blackScholesCall(s0, strike, rate, sigma, maturity),
        // The discounted terminal price has known mean s0 (risk-neutral pricing).
        control: { g: (u) => discount * optionTerminal(u), mean: s0, tex: 'e^{-rT} S_T' },
        tex: 'e^{-rT}\\max(S_T - K, 0)',
        exactTex: 'C_{BS}',
      };
    }
  }
}

/** Midpoint rule on [a, b]; midpoints avoid the endpoints where Phi^{-1} diverges. */
function midpoint(h: (u: number) => number, a: number, b: number, points: number): number {
  const width = (b - a) / points;
  let sum = 0;
  for (let i = 0; i < points; i += 1) sum += h(a + (i + 0.5) * width);
  return sum * width;
}

const QUADRATURE_POINTS = 60000;

export interface ExactVariances {
  /** Var(f(U)), the variance of one plain evaluation. */
  plain: number;
  /** Cov(f(U), f(1 - U)). */
  antitheticCov: number;
  /** Cov(f(U), g(U)) and Var(g(U)) for the control variable. */
  controlCov: number;
  controlVar: number;
}

export function exactMoments(item: Integrand): ExactVariances {
  const { f, exact } = item;
  const { g, mean } = item.control;
  const second = midpoint((u) => f(u) ** 2, 0, 1, QUADRATURE_POINTS);
  const cross = midpoint((u) => f(u) * f(1 - u), 0, 1, QUADRATURE_POINTS);
  const fg = midpoint((u) => f(u) * g(u), 0, 1, QUADRATURE_POINTS);
  const g2 = midpoint((u) => g(u) ** 2, 0, 1, QUADRATURE_POINTS);
  return {
    plain: second - exact * exact,
    antitheticCov: cross - exact * exact,
    controlCov: fg - exact * mean,
    controlVar: g2 - mean * mean,
  };
}

/** Variance of the plain estimator with n evaluations. */
export function plainVariance(moments: ExactVariances, n: number): number {
  return moments.plain / n;
}

/** Variance of the antithetic estimator with n evaluations, that is n/2 pairs. */
export function antitheticVariance(moments: ExactVariances, n: number): number {
  return (moments.plain + moments.antitheticCov) / n;
}

/** Optimal control coefficient c* = -Cov(f, g) / Var(g). */
export function optimalControl(moments: ExactVariances): number {
  return -moments.controlCov / moments.controlVar;
}

/** Variance of the control-variate estimator with the optimal coefficient. */
export function controlVariance(moments: ExactVariances, n: number): number {
  return (moments.plain - moments.controlCov ** 2 / moments.controlVar) / n;
}

/** Var(f(U) | U in stratum k) for K equal strata. */
export function stratumVariances(item: Integrand, strata: number): number[] {
  const points = Math.max(200, Math.round(QUADRATURE_POINTS / strata));
  return Array.from({ length: strata }, (_, k) => {
    const a = k / strata;
    const b = (k + 1) / strata;
    const mean = midpoint(item.f, a, b, points) * strata;
    const second = midpoint((u) => item.f(u) ** 2, a, b, points) * strata;
    return Math.max(0, second - mean * mean);
  });
}

/** Variance of the stratified estimator with m evaluations in each of K equal strata. */
export function stratifiedVariance(variances: readonly number[], perStratum: number): number {
  const K = variances.length;
  return variances.reduce((sum, v) => sum + v, 0) / (K * K * perStratum);
}

/** One plain estimate with n evaluations; also returns the points used. */
export function plainEstimate(
  item: Integrand,
  n: number,
  random: Random,
): { estimate: number; points: number[] } {
  const points = Array.from({ length: n }, () => random.next());
  return { estimate: points.reduce((s, u) => s + item.f(u), 0) / n, points };
}

/** Antithetic estimate with n evaluations: n/2 pairs (U, 1 - U). */
export function antitheticEstimate(
  item: Integrand,
  n: number,
  random: Random,
): { estimate: number; points: number[] } {
  const pairs = Math.max(1, Math.floor(n / 2));
  const points = Array.from({ length: pairs }, () => random.next());
  const sum = points.reduce((s, u) => s + (item.f(u) + item.f(1 - u)) / 2, 0);
  return { estimate: sum / pairs, points };
}

/**
 * Control-variate estimate mean(f) + c (mean(g) - E[g]). With `coefficient`
 * null the coefficient is estimated from the same sample by least squares.
 */
export function controlEstimate(
  item: Integrand,
  n: number,
  random: Random,
  coefficient: number | null,
): { estimate: number; points: number[]; c: number; plain: number } {
  const points = Array.from({ length: n }, () => random.next());
  const fs = points.map(item.f);
  const gs = points.map(item.control.g);
  const fBar = fs.reduce((s, v) => s + v, 0) / n;
  const gBar = gs.reduce((s, v) => s + v, 0) / n;
  let c = coefficient;
  if (c === null) {
    let sfg = 0;
    let sgg = 0;
    for (let i = 0; i < n; i += 1) {
      sfg += ((fs[i] ?? 0) - fBar) * ((gs[i] ?? 0) - gBar);
      sgg += ((gs[i] ?? 0) - gBar) ** 2;
    }
    c = sgg > 0 ? -sfg / sgg : 0;
  }
  return { estimate: fBar + c * (gBar - item.control.mean), points, c, plain: fBar };
}

/** Stratified estimate with m uniform points in each of K equal strata. */
export function stratifiedEstimate(
  item: Integrand,
  strata: number,
  perStratum: number,
  random: Random,
): { estimate: number; points: number[] } {
  const points: number[] = [];
  let total = 0;
  for (let k = 0; k < strata; k += 1) {
    let sum = 0;
    for (let j = 0; j < perStratum; j += 1) {
      const u = (k + random.next()) / strata;
      points.push(u);
      sum += item.f(u);
    }
    total += sum / perStratum;
  }
  return { estimate: total / strata, points };
}

/** Unbiased sample variance. */
export function sampleVariance(values: readonly number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  return values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1);
}
