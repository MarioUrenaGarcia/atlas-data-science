import { normal } from '../distributions/continuous.ts';
import type { Random } from '../random/index.ts';
import { quantile } from '../stats/index.ts';

/** Simple returns R_t = P_t / P_{t-1} - 1. */
export function simpleReturns(prices: readonly number[]): number[] {
  return prices.slice(1).map((p, t) => p / (prices[t] ?? 1) - 1);
}

/** Log returns r_t = log(P_t / P_{t-1}). They add up over time. */
export function logReturns(prices: readonly number[]): number[] {
  return prices.slice(1).map((p, t) => Math.log(p / (prices[t] ?? 1)));
}

export interface GarchSpec {
  omega: number;
  /** ARCH coefficients alpha_1..alpha_q on past squared shocks. */
  alpha: readonly number[];
  /** GARCH coefficients beta_1..beta_p on past conditional variances. */
  beta?: readonly number[];
  /** GJR leverage coefficient on squared negative shocks. */
  gamma?: number;
}

export interface VolatilityPath {
  returns: number[];
  /** Conditional variance sigma_t^2 of each return given the past. */
  variance: number[];
}

/**
 * Simulates GARCH(p, q) returns with normal innovations, with an optional
 * GJR term: sigma_t^2 = omega + sum alpha_i e_{t-i}^2 + gamma 1{e_{t-1} < 0} e_{t-1}^2 + sum beta_j sigma_{t-j}^2.
 * Without beta it is an ARCH(q) model.
 */
export function simulateGarch(
  spec: GarchSpec,
  n: number,
  random: Random,
  burnIn = 300,
): VolatilityPath {
  const beta = spec.beta ?? [];
  const gamma = spec.gamma ?? 0;
  const persistence =
    spec.alpha.reduce((a, b) => a + b, 0) + beta.reduce((a, b) => a + b, 0) + gamma / 2;
  const start = persistence < 1 ? spec.omega / (1 - persistence) : spec.omega;
  const e: number[] = [];
  const s2: number[] = [];
  for (let t = 0; t < n + burnIn; t += 1) {
    let v = spec.omega;
    spec.alpha.forEach((a, i) => {
      const past = e[t - i - 1];
      v += a * (past === undefined ? start : past * past);
    });
    const last = e[t - 1];
    if (gamma && last !== undefined && last < 0) v += gamma * last * last;
    beta.forEach((b, j) => {
      v += b * (s2[t - j - 1] ?? start);
    });
    s2.push(v);
    e.push(Math.sqrt(v) * random.normal());
  }
  return { returns: e.slice(burnIn), variance: s2.slice(burnIn) };
}

/** Unconditional variance of a stationary GARCH(1,1): omega / (1 - alpha - beta). */
export function garchUnconditionalVariance(omega: number, alpha: number, beta: number): number {
  return omega / (1 - alpha - beta);
}

/** Conditional variances implied by GARCH(1,1) parameters for an observed return series. */
export function garchFilter(
  returns: readonly number[],
  omega: number,
  alpha: number,
  beta: number,
): number[] {
  const n = returns.length;
  const sample = returns.reduce((a, r) => a + r * r, 0) / Math.max(1, n);
  let v = sample;
  const out: number[] = [];
  returns.forEach((_, t) => {
    if (t > 0) v = omega + alpha * (returns[t - 1] ?? 0) ** 2 + beta * v;
    out.push(v);
  });
  return out;
}

/** Gaussian log-likelihood of returns given conditional variances. */
export function garchLogLikelihood(
  returns: readonly number[],
  variance: readonly number[],
): number {
  let s = 0;
  returns.forEach((r, t) => {
    const v = variance[t] ?? 1;
    s += -0.5 * (Math.log(2 * Math.PI * v) + (r * r) / v);
  });
  return s;
}

/**
 * EGARCH(1,1) log-variance recursion:
 * log sigma_t^2 = omega + beta log sigma_{t-1}^2 + alpha (|z_{t-1}| - E|z|) + gamma z_{t-1}.
 */
export function simulateEgarch(
  spec: { omega: number; alpha: number; beta: number; gamma: number },
  n: number,
  random: Random,
  burnIn = 300,
): VolatilityPath {
  const meanAbs = Math.sqrt(2 / Math.PI);
  let logv = spec.omega / (1 - spec.beta);
  let z = 0;
  const returns: number[] = [];
  const variance: number[] = [];
  for (let t = 0; t < n + burnIn; t += 1) {
    if (t > 0)
      logv = spec.omega + spec.beta * logv + spec.alpha * (Math.abs(z) - meanAbs) + spec.gamma * z;
    z = random.normal();
    const v = Math.exp(logv);
    if (t >= burnIn) {
      variance.push(v);
      returns.push(Math.sqrt(v) * z);
    }
  }
  return { returns, variance };
}

/**
 * Basic stochastic volatility model: h_t = mu + phi (h_{t-1} - mu) + sigma_eta eta_t,
 * r_t = exp(h_t / 2) e_t, with independent normal shocks.
 */
export function simulateStochasticVolatility(
  spec: { mu: number; phi: number; sigmaEta: number },
  n: number,
  random: Random,
): VolatilityPath {
  let h = spec.mu;
  const returns: number[] = [];
  const variance: number[] = [];
  for (let t = 0; t < n; t += 1) {
    h = spec.mu + spec.phi * (h - spec.mu) + spec.sigmaEta * random.normal();
    const v = Math.exp(h);
    variance.push(v);
    returns.push(Math.sqrt(v) * random.normal());
  }
  return { returns, variance };
}

/** Historical VaR at level p: the loss exceeded with probability 1 - p, reported as a positive number. */
export function historicalVar(returns: readonly number[], level: number): number {
  return -quantile(returns, 1 - level);
}

/** Historical expected shortfall: mean loss in the worst 1 - level fraction of returns. */
export function historicalExpectedShortfall(returns: readonly number[], level: number): number {
  const cut = quantile(returns, 1 - level);
  const tail = returns.filter((r) => r <= cut);
  return -tail.reduce((a, r) => a + r, 0) / Math.max(1, tail.length);
}

/** Normal VaR: -(mu + sigma z_{1-level}). */
export function normalVar(mu: number, sigma: number, level: number): number {
  return -(mu + sigma * normal().quantile(1 - level));
}

/** Normal expected shortfall: -mu + sigma phi(z_{1-level}) / (1 - level). */
export function normalExpectedShortfall(mu: number, sigma: number, level: number): number {
  const z = normal().quantile(1 - level);
  return -mu + (sigma * normal().pdf(z)) / (1 - level);
}
