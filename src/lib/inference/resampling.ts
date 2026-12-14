import { standardNormalCdf, standardNormalQuantile } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';
import { mean, quantile, standardDeviation } from '../stats/index.ts';

export type Statistic = (sample: readonly number[]) => number;

/** One resample of the same size drawn with replacement. */
export function resample(g: Random, data: readonly number[]): number[] {
  const n = data.length;
  return Array.from({ length: n }, () => data[g.int(0, n - 1)] as number);
}

/** Indices of one resample with replacement, useful to show which observations were drawn. */
export function resampleIndices(g: Random, n: number, size = n): number[] {
  return Array.from({ length: size }, () => g.int(0, n - 1));
}

/** B nonparametric bootstrap replicates of a statistic. */
export function bootstrapReplicates(
  g: Random,
  data: readonly number[],
  statistic: Statistic,
  B: number,
): number[] {
  return Array.from({ length: B }, () => statistic(resample(g, data)));
}

export interface Interval {
  lower: number;
  upper: number;
}

/** Percentile interval: the alpha/2 and 1 - alpha/2 quantiles of the replicates. */
export function percentileInterval(replicates: readonly number[], alpha: number): Interval {
  return {
    lower: quantile(replicates, alpha / 2),
    upper: quantile(replicates, 1 - alpha / 2),
  };
}

/** Normal interval with the bootstrap standard error: estimate -/+ z se. */
export function normalBootstrapInterval(
  estimate: number,
  replicates: readonly number[],
  alpha: number,
): Interval {
  const se = standardDeviation(replicates);
  const z = standardNormalQuantile(1 - alpha / 2);
  return { lower: estimate - z * se, upper: estimate + z * se };
}

export interface JackknifeResult {
  /** Leave-one-out values theta_(i). */
  values: number[];
  /** Mean of the leave-one-out values. */
  average: number;
  /** Bias estimate (n - 1)(average - estimate). */
  bias: number;
  /** Standard error sqrt((n - 1)/n sum (theta_(i) - average)^2). */
  se: number;
  estimate: number;
}

export function jackknife(data: readonly number[], statistic: Statistic): JackknifeResult {
  const n = data.length;
  const estimate = statistic(data);
  const values = data.map((_, i) => statistic(data.filter((__, j) => j !== i)));
  const average = mean(values);
  const se = Math.sqrt(((n - 1) / n) * values.reduce((s, v) => s + (v - average) ** 2, 0));
  return { values, average, bias: (n - 1) * (average - estimate), se, estimate };
}

export interface BcaDetails extends Interval {
  /** Bias correction z0 = Phi^-1(proportion of replicates below the estimate). */
  z0: number;
  /** Acceleration estimated with the jackknife. */
  acceleration: number;
  /** Adjusted lower and upper percentile levels. */
  levels: [number, number];
}

/** Bias-corrected and accelerated (BCa) interval of Efron (1987). */
export function bcaInterval(
  data: readonly number[],
  statistic: Statistic,
  replicates: readonly number[],
  alpha: number,
): BcaDetails {
  const estimate = statistic(data);
  const B = replicates.length;
  // Ties at the estimate count one half so that z0 is 0 for a symmetric discrete case.
  const below =
    replicates.filter((r) => r < estimate).length +
    0.5 * replicates.filter((r) => r === estimate).length;
  const proportion = Math.min(Math.max(below / B, 0.5 / B), 1 - 0.5 / B);
  const z0 = standardNormalQuantile(proportion);
  const jack = jackknife(data, statistic);
  const d = jack.values.map((v) => jack.average - v);
  const num = d.reduce((s, v) => s + v ** 3, 0);
  const den = 6 * d.reduce((s, v) => s + v * v, 0) ** 1.5;
  const acceleration = den > 0 ? num / den : 0;
  const adjust = (p: number): number => {
    const z = standardNormalQuantile(p);
    return standardNormalCdf(z0 + (z0 + z) / (1 - acceleration * (z0 + z)));
  };
  const lowLevel = adjust(alpha / 2);
  const highLevel = adjust(1 - alpha / 2);
  return {
    lower: quantile(replicates, lowLevel),
    upper: quantile(replicates, highLevel),
    z0,
    acceleration,
    levels: [lowLevel, highLevel],
  };
}

export interface StudentizedResult extends Interval {
  /** Studentized replicates t* = (theta* - estimate) / se*. */
  t: number[];
  se: number;
}

/**
 * Bootstrap-t interval for the mean, with the plug-in standard error s/sqrt(n)
 * inside every resample: [mean - t*_(1 - a/2) se, mean - t*_(a/2) se].
 */
export function bootstrapTMean(
  g: Random,
  data: readonly number[],
  B: number,
  alpha: number,
): StudentizedResult & { means: number[] } {
  const n = data.length;
  const estimate = mean(data);
  const se = standardDeviation(data) / Math.sqrt(n);
  const t: number[] = [];
  const means: number[] = [];
  for (let b = 0; b < B; b += 1) {
    const r = resample(g, data);
    const m = mean(r);
    const s = standardDeviation(r) / Math.sqrt(n);
    means.push(m);
    // A resample of identical values has no spread; it carries no studentized information.
    if (s > 0) t.push((m - estimate) / s);
  }
  return {
    lower: estimate - quantile(t, 1 - alpha / 2) * se,
    upper: estimate - quantile(t, alpha / 2) * se,
    t,
    se,
    means,
  };
}

/** Moving-block bootstrap: overlapping blocks of length l concatenated to length n. */
export function movingBlockResample(
  g: Random,
  series: readonly number[],
  blockLength: number,
): { values: number[]; starts: number[] } {
  const n = series.length;
  const l = Math.max(1, Math.min(blockLength, n));
  const values: number[] = [];
  const starts: number[] = [];
  while (values.length < n) {
    const start = g.int(0, n - l);
    starts.push(start);
    for (let k = 0; k < l && values.length < n; k += 1) values.push(series[start + k] as number);
  }
  return { values, starts };
}

/** One subsample of size b drawn without replacement. */
export function subsample(g: Random, data: readonly number[], b: number): number[] {
  return g.sample(data, b);
}

/** Difference of means of two groups given a vector of labels (true = treatment). */
export function labelledDifference(
  values: readonly number[],
  labels: readonly boolean[],
  statistic: Statistic = mean,
): number {
  const a = values.filter((_, i) => labels[i]);
  const b = values.filter((_, i) => !labels[i]);
  return statistic(a) - statistic(b);
}

/** Monte Carlo permutation p-value (two-sided) with the +1 correction of Phipson and Smyth. */
export function permutationPValue(observed: number, permuted: readonly number[]): number {
  const extreme = permuted.filter((v) => Math.abs(v) >= Math.abs(observed) - 1e-12).length;
  return (extreme + 1) / (permuted.length + 1);
}

/**
 * Bootstrap-t interval for any statistic: each resample is studentized with
 * its own jackknife standard error, so no formula for the standard error is
 * needed. Resamples with zero jackknife spread are skipped.
 */
export function bootstrapT(
  g: Random,
  data: readonly number[],
  statistic: Statistic,
  B: number,
  alpha: number,
): StudentizedResult & { replicates: number[] } {
  const estimate = statistic(data);
  const se = jackknife(data, statistic).se;
  const t: number[] = [];
  const replicates: number[] = [];
  for (let b = 0; b < B; b += 1) {
    const r = resample(g, data);
    const value = statistic(r);
    replicates.push(value);
    const s = jackknife(r, statistic).se;
    if (s > 0) t.push((value - estimate) / s);
  }
  return {
    lower: estimate - quantile(t, 1 - alpha / 2) * se,
    upper: estimate - quantile(t, alpha / 2) * se,
    t,
    se,
    replicates,
  };
}
