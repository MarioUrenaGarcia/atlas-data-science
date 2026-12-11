import { chiSquare, normal } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';
import { mean, sorted, standardDeviation, sum } from '../stats/index.ts';
import type { TestResult } from './tests.ts';

const standard = normal(0, 1);

/** Kolmogorov-Smirnov distance between the empirical CDF of the data and a CDF. */
export function ksStatistic(data: readonly number[], cdf: (x: number) => number): number {
  const x = sorted(data);
  const n = x.length;
  let d = 0;
  x.forEach((v, i) => {
    const f = cdf(v);
    d = Math.max(d, (i + 1) / n - f, f - i / n);
  });
  return d;
}

/** Asymptotic Kolmogorov tail probability with the Stephens small-sample adjustment. */
export function kolmogorovPValue(d: number, n: number): number {
  const root = Math.sqrt(n);
  const lambda = (root + 0.12 + 0.11 / root) * d;
  if (lambda < 0.2) return 1;
  let total = 0;
  for (let j = 1; j <= 100; j += 1) {
    const term = 2 * (j % 2 === 1 ? 1 : -1) * Math.exp(-2 * j * j * lambda * lambda);
    total += term;
    if (Math.abs(term) < 1e-12) break;
  }
  return Math.min(1, Math.max(0, total));
}

/** One-sample Kolmogorov-Smirnov test against a fully specified CDF. */
export function ksTest(data: readonly number[], cdf: (x: number) => number): TestResult {
  const d = ksStatistic(data, cdf);
  return { statistic: d, pValue: kolmogorovPValue(d, data.length) };
}

/** Kolmogorov-Smirnov distance to the normal with the sample mean and deviation. */
export function lillieforsStatistic(data: readonly number[]): number {
  const m = mean(data);
  const s = standardDeviation(data);
  return ksStatistic(data, (x) => standard.cdf((x - m) / s));
}

/**
 * Lilliefors test: the KS distance with estimated parameters is smaller
 * than with known ones, so its null distribution is obtained by simulating
 * normal samples of the same size.
 */
export function lillieforsTest(
  data: readonly number[],
  random: Random,
  simulations = 1000,
): TestResult {
  const d = lillieforsStatistic(data);
  const n = data.length;
  let exceed = 0;
  for (let k = 0; k < simulations; k += 1) {
    const sim = Array.from({ length: n }, () => random.normal(0, 1));
    if (lillieforsStatistic(sim) >= d) exceed += 1;
  }
  return { statistic: d, pValue: (exceed + 1) / (simulations + 1) };
}

/** Anderson-Darling statistic against the normal with estimated parameters, with Stephens' correction. */
export function andersonDarlingNormal(data: readonly number[]): TestResult {
  const x = sorted(data);
  const n = x.length;
  const m = mean(x);
  const s = standardDeviation(x);
  const z = x.map((v) => Math.min(1 - 1e-15, Math.max(1e-15, standard.cdf((v - m) / s))));
  const a2 =
    -n -
    sum(z.map((f, i) => (2 * i + 1) * (Math.log(f) + Math.log(1 - (z[n - 1 - i] ?? 0.5))))) / n;
  const corrected = a2 * (1 + 0.75 / n + 2.25 / (n * n));
  // D'Agostino and Stephens' piecewise approximation of the p-value.
  let p: number;
  if (corrected >= 0.6) p = Math.exp(1.2937 - 5.709 * corrected + 0.0186 * corrected * corrected);
  else if (corrected >= 0.34)
    p = Math.exp(0.9177 - 4.279 * corrected - 1.38 * corrected * corrected);
  else if (corrected >= 0.2)
    p = 1 - Math.exp(-8.318 + 42.796 * corrected - 59.938 * corrected * corrected);
  else p = 1 - Math.exp(-13.436 + 101.14 * corrected - 223.73 * corrected * corrected);
  return { statistic: corrected, pValue: Math.min(1, Math.max(0, p)) };
}

/**
 * Jarque-Bera test. It uses the plain moment ratios g1 = m3 / m2^1.5 and
 * g2 = m4 / m2^2 - 3, as Jarque and Bera defined it, not the small-sample
 * adjusted G1 and G2: the adjusted versions inflate the statistic for small n.
 */
export function jarqueBera(data: readonly number[]): TestResult {
  const n = data.length;
  const m = data.reduce((t, v) => t + v, 0) / n;
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (const v of data) {
    const d = v - m;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  }
  m2 /= n;
  m3 /= n;
  m4 /= n;
  const s = m3 / m2 ** 1.5;
  const k = m4 / (m2 * m2) - 3;
  const statistic = (n / 6) * (s * s + (k * k) / 4);
  return { statistic, pValue: 1 - chiSquare(2).cdf(statistic), degrees: 2 };
}

const poly = (c: readonly number[], x: number) => c.reduce((acc, v, i) => acc + v * x ** i, 0);

/**
 * Shapiro-Wilk W with Royston's (1992) approximation of the coefficients and
 * of the p-value, valid for 3 to 5000 observations.
 */
export function shapiroWilk(data: readonly number[]): TestResult & { coefficients: number[] } {
  const x = sorted(data);
  const n = x.length;
  const m = x.map((_, i) => standard.quantile((i + 1 - 0.375) / (n + 0.25)));
  const msum = sum(m.map((v) => v * v));
  const u = 1 / Math.sqrt(n);
  const mn = m[n - 1] ?? 0;
  const mn1 = m[n - 2] ?? 0;
  const an =
    mn / Math.sqrt(msum) + poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], u);
  const a = new Array<number>(n).fill(0);
  if (n === 3) {
    a[0] = -Math.SQRT1_2;
    a[2] = Math.SQRT1_2;
  } else if (n <= 5) {
    const phi = (msum - 2 * mn * mn) / (1 - 2 * an * an);
    for (let i = 1; i < n - 1; i += 1) a[i] = (m[i] ?? 0) / Math.sqrt(phi);
    a[0] = -an;
    a[n - 1] = an;
  } else {
    const an1 =
      mn1 / Math.sqrt(msum) + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], u);
    const phi = (msum - 2 * mn * mn - 2 * mn1 * mn1) / (1 - 2 * an * an - 2 * an1 * an1);
    for (let i = 2; i < n - 2; i += 1) a[i] = (m[i] ?? 0) / Math.sqrt(phi);
    a[0] = -an;
    a[1] = -an1;
    a[n - 2] = an1;
    a[n - 1] = an;
  }
  const xbar = mean(x);
  const ss = sum(x.map((v) => (v - xbar) ** 2));
  const w = Math.min(1, sum(a.map((c, i) => c * (x[i] ?? 0))) ** 2 / ss);
  let p: number;
  if (n === 3) {
    p = Math.max(
      0,
      Math.min(1, (6 / Math.PI) * (Math.asin(Math.sqrt(w)) - Math.asin(Math.sqrt(0.75)))),
    );
  } else if (n <= 11) {
    const gamma = -2.273 + 0.459 * n;
    const mu = poly([0.544, -0.39978, 0.025054, -0.0006714], n);
    const sigma = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
    const arg = gamma - Math.log(1 - w);
    p = arg <= 0 ? 0 : 1 - standard.cdf((-Math.log(arg) - mu) / sigma);
  } else {
    const l = Math.log(n);
    const mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], l);
    const sigma = Math.exp(poly([-0.4803, -0.082676, 0.0030302], l));
    p = 1 - standard.cdf((Math.log(1 - w) - mu) / sigma);
  }
  return { statistic: w, pValue: Math.min(1, Math.max(0, p)), coefficients: a };
}
