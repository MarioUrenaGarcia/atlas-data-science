import { chiSquare } from '../distributions/continuous.ts';
import type { Random } from '../random/index.ts';
import { mean } from '../stats/index.ts';

/** Independent normal noise with mean zero and the given standard deviation. */
export function whiteNoise(n: number, sd: number, random: Random): number[] {
  return Array.from({ length: n }, () => random.normal(0, sd));
}

/** Random walk y_t = y_{t-1} + drift + e_t starting at `start`. */
export function randomWalk(
  n: number,
  drift: number,
  sd: number,
  random: Random,
  start = 0,
): number[] {
  const out: number[] = [];
  let level = start;
  for (let t = 0; t < n; t += 1) {
    level += drift + random.normal(0, sd);
    out.push(level);
  }
  return out;
}

/**
 * Lag operator: value of the series k steps before each time, NaN where it
 * does not exist. B^k y_t = y_{t-k}.
 */
export function lag(series: readonly number[], k: number): number[] {
  return series.map((_, t) => (t - k >= 0 && t - k < series.length ? (series[t - k] ?? NaN) : NaN));
}

/** Differences of order d: (1 - B)^d y. The result is d values shorter. */
export function difference(series: readonly number[], d = 1): number[] {
  let out = [...series];
  for (let k = 0; k < d; k += 1) out = out.slice(1).map((v, t) => v - (out[t] ?? 0));
  return out;
}

/** Seasonal differences of order D with period m: (1 - B^m)^D y. The result is D m values shorter. */
export function seasonalDifference(series: readonly number[], m: number, d = 1): number[] {
  let out = [...series];
  for (let k = 0; k < d; k += 1) out = out.slice(m).map((v, t) => v - (out[t] ?? 0));
  return out;
}

/** Rebuilds a series from its first differences and the first original value. */
export function undifference(differences: readonly number[], first: number): number[] {
  const out = [first];
  for (const d of differences) out.push((out[out.length - 1] ?? 0) + d);
  return out;
}

/**
 * Sample autocovariance at lag h with the 1/n convention, which keeps the
 * autocovariance matrix positive semidefinite.
 */
export function autocovariance(series: readonly number[], h: number): number {
  const n = series.length;
  const m = mean(series);
  let s = 0;
  for (let t = 0; t + h < n; t += 1) s += ((series[t] ?? 0) - m) * ((series[t + h] ?? 0) - m);
  return s / n;
}

/** Sample autocorrelations r_0 = 1, r_1, ..., r_maxLag. */
export function acf(series: readonly number[], maxLag: number): number[] {
  const g0 = autocovariance(series, 0);
  return Array.from({ length: maxLag + 1 }, (_, h) =>
    g0 === 0 ? (h === 0 ? 1 : 0) : autocovariance(series, h) / g0,
  );
}

/**
 * Partial autocorrelations phi_11, phi_22, ..., phi_kk from autocorrelations
 * with the Durbin-Levinson recursion. Index 0 holds lag 1.
 */
export function pacfFromAcf(rho: readonly number[], maxLag: number): number[] {
  const out: number[] = [];
  let phi: number[] = [];
  for (let k = 1; k <= maxLag; k += 1) {
    let num = rho[k] ?? 0;
    let den = 1;
    for (let j = 1; j < k; j += 1) {
      num -= (phi[j - 1] ?? 0) * (rho[k - j] ?? 0);
      den -= (phi[j - 1] ?? 0) * (rho[j] ?? 0);
    }
    const phiKK = den === 0 ? 0 : num / den;
    const next = phi.map((p, j) => p - phiKK * (phi[k - 2 - j] ?? 0));
    next.push(phiKK);
    phi = next;
    out.push(phiKK);
  }
  return out;
}

/** Sample partial autocorrelations at lags 1..maxLag. */
export function pacf(series: readonly number[], maxLag: number): number[] {
  return pacfFromAcf(acf(series, maxLag), maxLag);
}

/** Approximate 95 % band for sample autocorrelations of white noise of length n. */
export function whiteNoiseBand(n: number, z = 1.96): number {
  return z / Math.sqrt(n);
}

export interface PortmanteauResult {
  statistic: number;
  df: number;
  pValue: number;
}

/**
 * Ljung-Box statistic Q = n (n + 2) sum_{k=1}^{h} r_k^2 / (n - k), compared
 * with a chi-square of h - fitdf degrees of freedom.
 */
export function ljungBox(series: readonly number[], h: number, fitdf = 0): PortmanteauResult {
  const n = series.length;
  const r = acf(series, h);
  let q = 0;
  for (let k = 1; k <= h; k += 1) q += (r[k] ?? 0) ** 2 / (n - k);
  q *= n * (n + 2);
  const df = Math.max(1, h - fitdf);
  return { statistic: q, df, pValue: 1 - chiSquare(df).cdf(q) };
}

/** Box-Pierce statistic Q = n sum_{k=1}^{h} r_k^2 with the same chi-square reference. */
export function boxPierce(series: readonly number[], h: number, fitdf = 0): PortmanteauResult {
  const n = series.length;
  const r = acf(series, h);
  let q = 0;
  for (let k = 1; k <= h; k += 1) q += (r[k] ?? 0) ** 2;
  q *= n;
  const df = Math.max(1, h - fitdf);
  return { statistic: q, df, pValue: 1 - chiSquare(df).cdf(q) };
}

/** Values grouped by season: subseries[s] holds the observations at positions s, s + m, s + 2m, ... */
export function seasonalSubseries(series: readonly number[], m: number): number[][] {
  const out: number[][] = Array.from({ length: m }, () => []);
  series.forEach((v, t) => out[t % m]?.push(v));
  return out;
}

/** Natural frequency and period: a period of m observations is a frequency of 1/m cycles per observation. */
export function periodToFrequency(m: number): number {
  return 1 / m;
}
