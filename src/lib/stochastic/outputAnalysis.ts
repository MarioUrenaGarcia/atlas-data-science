import { studentT } from '../distributions/index.ts';
import { Random } from '../random/index.ts';

/**
 * Output analysis of steady-state simulations: initialization bias, Welch's
 * graphical procedure, batch means and the coverage of confidence intervals.
 * The test bed is the sequence of waiting times in an M/M/1 queue, generated
 * by Lindley's recursion W_{k+1} = max(0, W_k + S_k - A_{k+1}), whose
 * steady-state mean is known exactly: Wq = rho / (mu - lambda).
 */

/** Waits in queue of n successive customers; the first one waits `initialWait`. */
export function lindleyWaits(
  lambda: number,
  mu: number,
  n: number,
  random: Random,
  initialWait = 0,
): number[] {
  const waits = new Array<number>(n);
  let w = initialWait;
  for (let k = 0; k < n; k += 1) {
    waits[k] = w;
    w = Math.max(0, w + random.exponential(mu) - random.exponential(lambda));
  }
  return waits;
}

export function steadyStateWait(lambda: number, mu: number): number {
  return lambda / mu / (mu - lambda);
}

/** Pointwise average of several replications of the same length. */
export function averageReplications(replications: readonly (readonly number[])[]): number[] {
  const m = Math.min(...replications.map((r) => r.length));
  const out = new Array<number>(m).fill(0);
  for (const r of replications) for (let i = 0; i < m; i += 1) out[i] = (out[i] ?? 0) + (r[i] ?? 0);
  return out.map((v) => v / replications.length);
}

/**
 * Welch's moving average with window w: a centered average of 2w + 1 terms,
 * shrunk near the start so that every point is centered.
 */
export function welchMovingAverage(averages: readonly number[], w: number): number[] {
  const m = averages.length;
  const prefix = [0];
  for (const v of averages) prefix.push((prefix.at(-1) ?? 0) + v);
  const out: number[] = [];
  for (let i = 0; i < m - w; i += 1) {
    const half = Math.min(i, w);
    const lo = i - half;
    const hi = i + half;
    out.push(((prefix[hi + 1] ?? 0) - (prefix[lo] ?? 0)) / (hi - lo + 1));
  }
  return out;
}

export function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((s, v) => s + v, 0) / values.length;
}

/** Lag-1 sample autocorrelation. */
export function lag1Autocorrelation(values: readonly number[]): number {
  const n = values.length;
  if (n < 3) return 0;
  const m = mean(values);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    const d = (values[i] ?? 0) - m;
    den += d * d;
    if (i + 1 < n) num += d * ((values[i + 1] ?? 0) - m);
  }
  return den > 0 ? num / den : 0;
}

export interface Interval {
  center: number;
  halfWidth: number;
}

export function tQuantile(confidence: number, degrees: number): number {
  return studentT(degrees).quantile(1 - (1 - confidence) / 2);
}

/** Interval that wrongly treats autocorrelated observations as independent. */
export function naiveInterval(values: readonly number[], confidence: number): Interval {
  const n = values.length;
  const m = mean(values);
  const s2 = values.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1);
  return { center: m, halfWidth: tQuantile(confidence, n - 1) * Math.sqrt(s2 / n) };
}

/** Means of `batches` consecutive batches of equal size; leftover values are dropped. */
export function batchMeans(values: readonly number[], batches: number): number[] {
  const size = Math.floor(values.length / batches);
  return Array.from({ length: batches }, (_, b) => {
    let sum = 0;
    for (let i = b * size; i < (b + 1) * size; i += 1) sum += values[i] ?? 0;
    return sum / size;
  });
}

/** Batch-means interval: the batch means are treated as nearly independent and normal. */
export function batchMeansInterval(
  values: readonly number[],
  batches: number,
  confidence: number,
): Interval & { means: number[] } {
  const means = batchMeans(values, batches);
  const interval = naiveInterval(means, confidence);
  return { ...interval, means };
}

export interface CoverageInput {
  lambda: number;
  mu: number;
  /** Customers per replication after the warm-up. */
  customers: number;
  warmup: number;
  batches: number;
  replications: number;
  confidence: number;
  seed: number;
}

export interface CoverageResult {
  truth: number;
  naive: Interval[];
  batch: Interval[];
}

/**
 * Independent long runs; each yields a naive interval and a batch-means
 * interval for the steady-state mean wait. Reports progress after each run.
 */
export function coverageExperiment(
  input: CoverageInput,
  onProgress: (fraction: number) => void = () => undefined,
): CoverageResult {
  const random = new Random(input.seed);
  const naive: Interval[] = [];
  const batch: Interval[] = [];
  const reportEvery = Math.max(1, Math.floor(input.replications / 50));
  for (let r = 0; r < input.replications; r += 1) {
    const waits = lindleyWaits(input.lambda, input.mu, input.warmup + input.customers, random);
    const kept = waits.slice(input.warmup);
    naive.push(naiveInterval(kept, input.confidence));
    const { center, halfWidth } = batchMeansInterval(kept, input.batches, input.confidence);
    batch.push({ center, halfWidth });
    if ((r + 1) % reportEvery === 0) onProgress((r + 1) / input.replications);
  }
  return { truth: steadyStateWait(input.lambda, input.mu), naive, batch };
}

export function covers(interval: Interval, truth: number): boolean {
  return Math.abs(interval.center - truth) <= interval.halfWidth;
}
