import { chiSquare, normal, studentT } from '../distributions/continuous.ts';
import { ols } from './unitRoot.ts';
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

export interface ArchLmResult {
  statistic: number;
  df: number;
  pValue: number;
  rSquared: number;
}

/**
 * Engle's ARCH LM test: regress the squared residuals on their own q lags
 * with a constant; n R^2 is asymptotically chi-square with q degrees of
 * freedom under constant conditional variance.
 */
export function archLmTest(residuals: readonly number[], lags: number): ArchLmResult {
  const sq = residuals.map((a) => a * a);
  const rows: number[][] = [];
  const y: number[] = [];
  for (let t = lags; t < sq.length; t += 1) {
    const row = [1];
    for (let j = 1; j <= lags; j += 1) row.push(sq[t - j] ?? 0);
    rows.push(row);
    y.push(sq[t] ?? 0);
  }
  const fit = ols(rows, y);
  const my = y.reduce((a, b) => a + b, 0) / Math.max(1, y.length);
  const sst = y.reduce((a, v) => a + (v - my) ** 2, 0);
  const sse = (fit?.residuals ?? []).reduce((a, e) => a + e * e, 0);
  const rSquared = sst === 0 ? 0 : 1 - sse / sst;
  const statistic = y.length * rSquared;
  return { statistic, df: lags, pValue: 1 - chiSquare(lags).cdf(statistic), rSquared };
}

/**
 * GARCH(1,1) variance forecasts from the variance of the next period:
 * E[sigma_{t+h}^2] = sigma_bar^2 + (alpha + beta)^(h-1) (sigma_{t+1}^2 - sigma_bar^2).
 */
export function garchVarianceForecast(
  next: number,
  omega: number,
  alpha: number,
  beta: number,
  horizon: number,
): number[] {
  const persistence = alpha + beta;
  const longRun = persistence < 1 ? omega / (1 - persistence) : Number.NaN;
  return Array.from({ length: horizon }, (_, h) =>
    persistence < 1 ? longRun + persistence ** h * (next - longRun) : next + h * omega,
  );
}

export interface FilteredVolatility {
  /** Filtered mean of the volatility exp(h_t / 2). */
  mean: number[];
  lower: number[];
  upper: number[];
}

/**
 * Bootstrap particle filter for the stochastic volatility model: particles
 * of h_t move with the AR(1) and are weighted by the normal density of r_t
 * with variance exp(h_t). Returns the filtered mean and the 5 % and 95 %
 * quantiles of the volatility exp(h_t / 2).
 */
export function filterStochasticVolatility(
  returns: readonly number[],
  spec: { mu: number; phi: number; sigmaEta: number },
  particles: number,
  random: Random,
): FilteredVolatility {
  const sdStationary = spec.sigmaEta / Math.sqrt(Math.max(1e-12, 1 - spec.phi * spec.phi));
  let h = Array.from({ length: particles }, () => spec.mu + sdStationary * random.normal());
  const out: FilteredVolatility = { mean: [], lower: [], upper: [] };
  for (const r of returns) {
    h = h.map((x) => spec.mu + spec.phi * (x - spec.mu) + spec.sigmaEta * random.normal());
    const logW = h.map((x) => -0.5 * (x + (r * r) / Math.exp(x)));
    const max = Math.max(...logW);
    const w = logW.map((l) => Math.exp(l - max));
    const total = w.reduce((a, b) => a + b, 0);
    const vols = h.map((x) => Math.exp(x / 2));
    out.mean.push(vols.reduce((a, v, i) => a + v * (w[i] ?? 0), 0) / total);
    const order = vols.map((v, i) => [v, (w[i] ?? 0) / total] as const).sort((a, b) => a[0] - b[0]);
    let acc = 0;
    let lower = order[0]?.[0] ?? 0;
    let upper = order[order.length - 1]?.[0] ?? 0;
    let lowerSet = false;
    for (const [v, p] of order) {
      acc += p;
      if (!lowerSet && acc >= 0.05) {
        lower = v;
        lowerSet = true;
      }
      if (acc >= 0.95) {
        upper = v;
        break;
      }
    }
    out.lower.push(lower);
    out.upper.push(upper);
    // Systematic resampling keeps the particle cloud on the likely volatilities.
    const step = total / particles;
    let u = random.uniform() * step;
    let i = 0;
    let c = w[0] ?? 0;
    const next: number[] = [];
    for (let k = 0; k < particles; k += 1) {
      while (u > c && i < particles - 1) {
        i += 1;
        c += w[i] ?? 0;
      }
      next.push(h[i] ?? 0);
      u += step;
    }
    h = next;
  }
  return out;
}

/** VaR of a Student t loss scaled to standard deviation sigma: sigma sqrt((nu - 2) / nu) t_{nu, level}. */
export function studentTVar(sigma: number, nu: number, level: number): number {
  return sigma * Math.sqrt((nu - 2) / nu) * studentT(nu).quantile(level);
}

/**
 * Expected shortfall of the same scaled Student t:
 * sigma sqrt((nu - 2) / nu) f(q) (nu + q^2) / ((nu - 1)(1 - level)), with q the t quantile.
 */
export function studentTExpectedShortfall(sigma: number, nu: number, level: number): number {
  const q = studentT(nu).quantile(level);
  return (
    (sigma * Math.sqrt((nu - 2) / nu) * studentT(nu).pdf(q) * (nu + q * q)) /
    ((nu - 1) * (1 - level))
  );
}
