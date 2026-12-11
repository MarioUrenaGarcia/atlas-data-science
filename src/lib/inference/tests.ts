import {
  chiSquare,
  fisherF,
  hypergeometric,
  noncentralT,
  normal,
  studentT,
} from '../distributions/index.ts';
import { mean, median, sum, variance } from '../stats/index.ts';
import { welchDegrees } from './intervals.ts';

export type Alternative = 'dos-colas' | 'mayor' | 'menor';

export interface TestResult {
  statistic: number;
  pValue: number;
  /** Degrees of freedom when the reference distribution has them. */
  degrees?: number;
}

const standard = normal(0, 1);

/** p-value of a statistic with a symmetric reference distribution given its CDF. */
export function pValueFromCdf(
  cdf: (x: number) => number,
  statistic: number,
  alternative: Alternative,
): number {
  switch (alternative) {
    case 'mayor':
      return 1 - cdf(statistic);
    case 'menor':
      return cdf(statistic);
    case 'dos-colas':
      return Math.min(1, 2 * Math.min(cdf(statistic), 1 - cdf(statistic)));
  }
}

/** z test for a mean with known standard deviation sigma. */
export function zTest(
  data: readonly number[],
  mu0: number,
  sigma: number,
  alternative: Alternative = 'dos-colas',
): TestResult {
  const z = (mean(data) - mu0) / (sigma / Math.sqrt(data.length));
  return { statistic: z, pValue: pValueFromCdf((x) => standard.cdf(x), z, alternative) };
}

/** One-sample t test. */
export function tTestOne(
  data: readonly number[],
  mu0: number,
  alternative: Alternative = 'dos-colas',
): TestResult {
  const n = data.length;
  const t = (mean(data) - mu0) / Math.sqrt(variance(data) / n);
  const dist = studentT(n - 1);
  return {
    statistic: t,
    pValue: pValueFromCdf((x) => dist.cdf(x), t, alternative),
    degrees: n - 1,
  };
}

/** Two-sample t test with pooled variance. */
export function tTestTwo(
  x: readonly number[],
  y: readonly number[],
  alternative: Alternative = 'dos-colas',
): TestResult {
  const n1 = x.length;
  const n2 = y.length;
  const sp2 = ((n1 - 1) * variance(x) + (n2 - 1) * variance(y)) / (n1 + n2 - 2);
  const t = (mean(x) - mean(y)) / Math.sqrt(sp2 * (1 / n1 + 1 / n2));
  const degrees = n1 + n2 - 2;
  const dist = studentT(degrees);
  return { statistic: t, pValue: pValueFromCdf((v) => dist.cdf(v), t, alternative), degrees };
}

/** Welch's two-sample t test, without assuming equal variances. */
export function tTestWelch(
  x: readonly number[],
  y: readonly number[],
  alternative: Alternative = 'dos-colas',
): TestResult {
  const v1 = variance(x);
  const v2 = variance(y);
  const t = (mean(x) - mean(y)) / Math.sqrt(v1 / x.length + v2 / y.length);
  const degrees = welchDegrees(v1, x.length, v2, y.length);
  const dist = studentT(degrees);
  return { statistic: t, pValue: pValueFromCdf((v) => dist.cdf(v), t, alternative), degrees };
}

/** Paired t test on the differences x_i - y_i. */
export function tTestPaired(
  x: readonly number[],
  y: readonly number[],
  alternative: Alternative = 'dos-colas',
): TestResult {
  return tTestOne(
    x.map((v, i) => v - (y[i] ?? 0)),
    0,
    alternative,
  );
}

/** z test for one proportion, using the null proportion in the standard error. */
export function proportionTest(
  x: number,
  n: number,
  p0: number,
  alternative: Alternative = 'dos-colas',
): TestResult {
  const z = (x / n - p0) / Math.sqrt((p0 * (1 - p0)) / n);
  return { statistic: z, pValue: pValueFromCdf((v) => standard.cdf(v), z, alternative) };
}

/** z test for the difference of two proportions with the pooled proportion. */
export function twoProportionTest(
  x1: number,
  n1: number,
  x2: number,
  n2: number,
  alternative: Alternative = 'dos-colas',
): TestResult {
  const p = (x1 + x2) / (n1 + n2);
  const z = (x1 / n1 - x2 / n2) / Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return { statistic: z, pValue: pValueFromCdf((v) => standard.cdf(v), z, alternative) };
}

/** Pearson chi-square goodness of fit against expected probabilities. */
export function chiSquareGoodnessOfFit(
  observed: readonly number[],
  probabilities: readonly number[],
  estimated = 0,
): TestResult {
  const n = sum(observed);
  const statistic = sum(
    observed.map((o, i) => (o - n * (probabilities[i] ?? 0)) ** 2 / (n * (probabilities[i] ?? 0))),
  );
  const degrees = observed.length - 1 - estimated;
  return { statistic, pValue: 1 - chiSquare(degrees).cdf(statistic), degrees };
}

/** Expected counts of a contingency table under independence. */
export function expectedCounts(table: readonly (readonly number[])[]): number[][] {
  const rows = table.map((r) => sum(r));
  const columns = (table[0] ?? []).map((_, j) => sum(table.map((r) => r[j] ?? 0)));
  const total = sum(rows);
  return rows.map((r) => columns.map((c) => (r * c) / total));
}

/** Pearson chi-square test of independence for a contingency table. */
export function chiSquareIndependence(table: readonly (readonly number[])[]): TestResult {
  const expected = expectedCounts(table);
  let statistic = 0;
  table.forEach((row, i) =>
    row.forEach((o, j) => {
      const e = expected[i]?.[j] ?? 0;
      statistic += (o - e) ** 2 / e;
    }),
  );
  const degrees = (table.length - 1) * ((table[0]?.length ?? 1) - 1);
  return { statistic, pValue: 1 - chiSquare(degrees).cdf(statistic), degrees };
}

/**
 * Fisher's exact test for a 2 x 2 table [[a, b], [c, d]]: with the margins
 * fixed, a is hypergeometric; the two-sided p-value adds the probabilities
 * of all tables no more likely than the observed one.
 */
export function fisherExact(
  table: readonly [readonly [number, number], readonly [number, number]],
): TestResult {
  const [[a, b], [c, d]] = table;
  const row1 = a + b;
  const col1 = a + c;
  const total = a + b + c + d;
  const dist = hypergeometric(total, col1, row1);
  const observed = dist.pmf(a);
  const lo = Math.max(0, row1 + col1 - total);
  const hi = Math.min(row1, col1);
  let p = 0;
  for (let k = lo; k <= hi; k += 1) {
    const q = dist.pmf(k);
    if (q <= observed * (1 + 1e-7)) p += q;
  }
  return { statistic: a, pValue: Math.min(1, p) };
}

/** McNemar's test for paired binary outcomes, from the discordant counts b and c. */
export function mcnemar(b: number, c: number, continuity = false): TestResult {
  const numerator = continuity ? (Math.abs(b - c) - 1) ** 2 : (b - c) ** 2;
  const statistic = b + c === 0 ? 0 : numerator / (b + c);
  return { statistic, pValue: 1 - chiSquare(1).cdf(statistic), degrees: 1 };
}

/** F test for equality of two normal variances (two-sided). */
export function fTest(x: readonly number[], y: readonly number[]): TestResult {
  const f = variance(x) / variance(y);
  const dist = fisherF(x.length - 1, y.length - 1);
  return { statistic: f, pValue: Math.min(1, 2 * Math.min(dist.cdf(f), 1 - dist.cdf(f))) };
}

/**
 * Levene's test in the Brown-Forsythe form: a one-way ANOVA on absolute
 * deviations from each group's median, robust to non-normality.
 */
export function leveneTest(
  groups: readonly (readonly number[])[],
  center: 'mediana' | 'media' = 'mediana',
): TestResult {
  const z = groups.map((g) => {
    const m = center === 'mediana' ? median(g) : mean(g);
    return g.map((v) => Math.abs(v - m));
  });
  return oneWayAnova(z);
}

/** One-way ANOVA F test. */
export function oneWayAnova(groups: readonly (readonly number[])[]): TestResult {
  const k = groups.length;
  const all = groups.flat();
  const n = all.length;
  const grand = mean(all);
  const between = sum(groups.map((g) => g.length * (mean(g) - grand) ** 2));
  const within = sum(groups.map((g) => sum(g.map((v) => (v - mean(g)) ** 2))));
  const statistic = between / (k - 1) / (within / (n - k));
  return { statistic, pValue: 1 - fisherF(k - 1, n - k).cdf(statistic), degrees: k - 1 };
}

/** Bartlett's test for equal variances across normal groups. */
export function bartlettTest(groups: readonly (readonly number[])[]): TestResult {
  const k = groups.length;
  const ns = groups.map((g) => g.length);
  const N = sum(ns);
  const vars = groups.map((g) => variance(g));
  const sp2 = sum(vars.map((v, i) => ((ns[i] ?? 0) - 1) * v)) / (N - k);
  const numerator =
    (N - k) * Math.log(sp2) - sum(vars.map((v, i) => ((ns[i] ?? 0) - 1) * Math.log(v)));
  const correction = 1 + (sum(ns.map((m) => 1 / (m - 1))) - 1 / (N - k)) / (3 * (k - 1));
  const statistic = numerator / correction;
  return { statistic, pValue: 1 - chiSquare(k - 1).cdf(statistic), degrees: k - 1 };
}

/** Two one-sided tests for equivalence of a mean to mu0 within (mu0 - delta, mu0 + delta). */
export function tostOne(
  data: readonly number[],
  mu0: number,
  delta: number,
): TestResult & { lower: TestResult; upper: TestResult } {
  const lower = tTestOne(data, mu0 - delta, 'mayor');
  const upper = tTestOne(data, mu0 + delta, 'menor');
  return {
    statistic: Math.min(lower.statistic, -upper.statistic),
    pValue: Math.max(lower.pValue, upper.pValue),
    lower,
    upper,
  };
}

/** Cohen's d with the pooled standard deviation, and Hedges' small-sample correction. */
export function cohenD(x: readonly number[], y: readonly number[]): { d: number; g: number } {
  const n1 = x.length;
  const n2 = y.length;
  const sp = Math.sqrt(((n1 - 1) * variance(x) + (n2 - 1) * variance(y)) / (n1 + n2 - 2));
  const d = (mean(x) - mean(y)) / sp;
  const g = d * (1 - 3 / (4 * (n1 + n2) - 9));
  return { d, g };
}

/** Power of a two-sided one-sample z test for a standardized effect size d. */
export function zPower(
  d: number,
  n: number,
  alpha: number,
  alternative: Alternative = 'dos-colas',
): number {
  const shift = d * Math.sqrt(n);
  if (alternative === 'mayor') return 1 - standard.cdf(standard.quantile(1 - alpha) - shift);
  if (alternative === 'menor') return standard.cdf(-standard.quantile(1 - alpha) - shift);
  const z = standard.quantile(1 - alpha / 2);
  return 1 - standard.cdf(z - shift) + standard.cdf(-z - shift);
}

/** Power of a two-sided two-sample t test with n per group and standardized effect d. */
export function tTwoSamplePower(d: number, n: number, alpha: number): number {
  const degrees = 2 * n - 2;
  const crit = studentT(degrees).quantile(1 - alpha / 2);
  const dist = noncentralT(degrees, d * Math.sqrt(n / 2));
  return 1 - dist.cdf(crit) + dist.cdf(-crit);
}

/** Smallest n per group reaching the target power in a two-sample t test. */
export function tTwoSampleSize(d: number, power: number, alpha: number): number {
  let n = 2;
  while (n < 100000 && tTwoSamplePower(d, n, alpha) < power) n += 1;
  return n;
}

export interface TrinityStats {
  lr: number;
  wald: number;
  score: number;
}

/** Likelihood ratio, Wald and score statistics for H0: p = p0 with x successes in n trials. */
export function binomialTrinity(x: number, n: number, p0: number): TrinityStats {
  const ll = (p: number) =>
    (x > 0 ? x * Math.log(p) : 0) + (n - x > 0 ? (n - x) * Math.log(1 - p) : 0);
  const hat = Math.min(1 - 1e-9, Math.max(1e-9, x / n));
  return {
    lr: 2 * (ll(hat) - ll(p0)),
    wald: (hat - p0) ** 2 / ((hat * (1 - hat)) / n),
    score: (x / n - p0) ** 2 / ((p0 * (1 - p0)) / n),
  };
}
