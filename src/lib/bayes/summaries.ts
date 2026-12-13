/**
 * Posterior summaries: point estimates (MAP, mean, median), equal-tailed
 * credible intervals and highest density intervals, both for distributions
 * with a quantile function and for samples; grid posteriors for arbitrary
 * prior and likelihood; Bayes factors and model averaging weights.
 */
import type { ContinuousDistribution } from '../distributions/types.ts';
import { logSumExp } from '../numerics/index.ts';

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const SEARCH_ITERATIONS = 100;

/** Equal-tailed credible interval: quantiles (1 - level) / 2 and (1 + level) / 2. */
export function equalTailedInterval(d: ContinuousDistribution, level: number): [number, number] {
  return [d.quantile((1 - level) / 2), d.quantile((1 + level) / 2)];
}

/**
 * Highest density interval of a unimodal distribution: among all intervals
 * [q(p), q(p + level)] with mass `level`, the shortest. Its endpoints have
 * equal density. Found by golden section search on the lower tail mass p.
 */
export function highestDensityInterval(d: ContinuousDistribution, level: number): [number, number] {
  const width = (p: number) => d.quantile(p + level) - d.quantile(p);
  let lo = 0;
  let hi = 1 - level;
  for (let i = 0; i < SEARCH_ITERATIONS; i += 1) {
    const a = hi - GOLDEN * (hi - lo);
    const b = lo + GOLDEN * (hi - lo);
    if (width(a) < width(b)) hi = b;
    else lo = a;
  }
  const p = (lo + hi) / 2;
  return [d.quantile(p), d.quantile(p + level)];
}

/** Mode of a unimodal density by golden section search on its support or a given bracket. */
export function posteriorMode(d: ContinuousDistribution, bracket?: [number, number]): number {
  let [lo, hi] = bracket ?? [d.quantile(1e-6), d.quantile(1 - 1e-6)];
  for (let i = 0; i < SEARCH_ITERATIONS; i += 1) {
    const a = hi - GOLDEN * (hi - lo);
    const b = lo + GOLDEN * (hi - lo);
    if (d.pdf(a) > d.pdf(b)) hi = b;
    else lo = a;
  }
  return (lo + hi) / 2;
}

/** Sample quantile with linear interpolation (type 7). */
export function sampleQuantile(sorted: readonly number[], p: number): number {
  const h = (sorted.length - 1) * p;
  const i = Math.floor(h);
  const lo = sorted[i] ?? Number.NaN;
  const hi = sorted[Math.min(i + 1, sorted.length - 1)] ?? lo;
  return lo + (h - i) * (hi - lo);
}

/** Shortest interval containing a fraction `level` of the samples. */
export function sampleHdi(samples: readonly number[], level: number): [number, number] {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  const m = Math.max(1, Math.ceil(level * n));
  let best: [number, number] = [sorted[0] ?? 0, sorted[n - 1] ?? 0];
  for (let i = 0; i + m - 1 < n; i += 1) {
    const lo = sorted[i] ?? 0;
    const hi = sorted[i + m - 1] ?? 0;
    if (hi - lo < best[1] - best[0]) best = [lo, hi];
  }
  return best;
}

export interface GridPosterior {
  grid: number[];
  prior: number[];
  likelihood: number[];
  /** Normalized posterior density on the grid. */
  posterior: number[];
  /** Evidence: integral of prior times likelihood. */
  evidence: number;
}

/**
 * Posterior on an equally spaced grid: prior density times likelihood,
 * normalized by the trapezoid rule. Works for any prior and likelihood.
 */
export function gridPosterior(
  grid: readonly number[],
  prior: (theta: number) => number,
  likelihood: (theta: number) => number,
): GridPosterior {
  const p = grid.map(prior);
  const l = grid.map(likelihood);
  const product = p.map((v, i) => v * (l[i] ?? 0));
  const h = grid.length > 1 ? (grid[1] ?? 0) - (grid[0] ?? 0) : 1;
  const evidence =
    product.reduce((s, v, i) => s + (i === 0 || i === product.length - 1 ? v / 2 : v), 0) * h;
  return {
    grid: [...grid],
    prior: p,
    likelihood: l,
    posterior: product.map((v) => (evidence > 0 ? v / evidence : 0)),
    evidence,
  };
}

/** Bayes factor B12 = evidence of model 1 over evidence of model 2, from log evidences. */
export const bayesFactor = (logEvidence1: number, logEvidence2: number) =>
  Math.exp(logEvidence1 - logEvidence2);

/** Posterior model probabilities from log evidences and prior model probabilities. */
export function modelProbabilities(
  logEvidences: readonly number[],
  priors?: readonly number[],
): number[] {
  const k = logEvidences.length;
  const logs = logEvidences.map((e, i) => e + Math.log(priors?.[i] ?? 1 / k));
  const total = logSumExp(logs);
  return logs.map((v) => Math.exp(v - total));
}

/** Jeffreys' verbal scale for a Bayes factor in favor of the numerator model. */
export function jeffreysScale(factor: number): string {
  if (factor < 1) return 'favorece al otro modelo';
  if (factor < 3) return 'apenas digna de mención';
  if (factor < 10) return 'sustancial';
  if (factor < 30) return 'fuerte';
  if (factor < 100) return 'muy fuerte';
  return 'decisiva';
}
