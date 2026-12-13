import { kolmogorovCdf } from '../limits/empirical.ts';
import type { Random } from '../random/index.ts';
import { quantile } from '../stats/index.ts';

export interface LabeledPoint {
  x: number;
  y: number;
  /** 1 for the positive (minority) class. */
  label: 0 | 1;
}

/** Two Gaussian clouds in the plane: positives around (+s/2, +s/2), negatives around (-s/2, -s/2). */
export function twoClasses(
  nPositive: number,
  nNegative: number,
  separation: number,
  random: Random,
): LabeledPoint[] {
  const half = separation / 2;
  const points: LabeledPoint[] = [];
  for (let i = 0; i < nNegative; i += 1)
    points.push({ x: random.normal(-half, 1), y: random.normal(-half, 1), label: 0 });
  for (let i = 0; i < nPositive; i += 1)
    points.push({ x: random.normal(half, 1), y: random.normal(half, 1), label: 1 });
  return points;
}

export interface BinaryMetrics {
  accuracy: number;
  recall: number;
  precision: number;
  specificity: number;
  balancedAccuracy: number;
}

export function binaryMetrics(
  labels: readonly number[],
  predictions: readonly number[],
): BinaryMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  labels.forEach((l, i) => {
    const p = predictions[i] ?? 0;
    if (p === 1 && l === 1) tp += 1;
    else if (p === 1) fp += 1;
    else if (l === 1) fn += 1;
    else tn += 1;
  });
  const recall = tp + fn === 0 ? Number.NaN : tp / (tp + fn);
  const specificity = tn + fp === 0 ? Number.NaN : tn / (tn + fp);
  return {
    accuracy: (tp + tn) / Math.max(1, labels.length),
    recall,
    precision: tp + fp === 0 ? Number.NaN : tp / (tp + fp),
    specificity,
    balancedAccuracy: (recall + specificity) / 2,
  };
}

/** Random subset of the majority class with the size of the minority class (or `target` rows). */
export function undersample(
  points: readonly LabeledPoint[],
  target: number,
  random: Random,
): LabeledPoint[] {
  const minority = points.filter((p) => p.label === 1);
  const majority = random.shuffle([...points.filter((p) => p.label === 0)]).slice(0, target);
  return [...majority, ...minority];
}

/** Minority rows duplicated at random until the minority reaches `target` rows. */
export function oversample(
  points: readonly LabeledPoint[],
  target: number,
  random: Random,
): LabeledPoint[] {
  const minority = points.filter((p) => p.label === 1);
  const extra: LabeledPoint[] = [];
  while (minority.length + extra.length < target && minority.length > 0) {
    const pick = minority[random.int(0, minority.length - 1)];
    if (pick) extra.push({ ...pick });
  }
  return [...points, ...extra];
}

export interface SyntheticPoint extends LabeledPoint {
  /** Indices (within the minority list) of the two points it interpolates. */
  from: number;
  to: number;
  gap: number;
}

/**
 * SMOTE: each synthetic minority point lies on the segment between a
 * minority point and one of its k nearest minority neighbors, at a uniform
 * random position along the segment.
 */
export function smote(
  points: readonly LabeledPoint[],
  count: number,
  k: number,
  random: Random,
): SyntheticPoint[] {
  const minority = points.filter((p) => p.label === 1);
  const out: SyntheticPoint[] = [];
  if (minority.length < 2) return out;
  for (let s = 0; s < count; s += 1) {
    const i = s % minority.length;
    const base = minority[i];
    if (!base) continue;
    const neighbors = minority
      .map((p, j) => ({ j, d: Math.hypot(p.x - base.x, p.y - base.y) }))
      .filter((c) => c.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, k);
    const pick = neighbors[random.int(0, neighbors.length - 1)];
    const other = pick ? minority[pick.j] : undefined;
    if (!other || !pick) continue;
    const gap = random.next();
    out.push({
      x: base.x + gap * (other.x - base.x),
      y: base.y + gap * (other.y - base.y),
      label: 1,
      from: i,
      to: pick.j,
      gap,
    });
  }
  return out;
}

/** Area under the ROC curve: the probability that a random positive scores above a random negative. */
export function auc(scores: readonly number[], labels: readonly number[]): number {
  const pos = scores.filter((_, i) => labels[i] === 1);
  const neg = scores.filter((_, i) => labels[i] !== 1);
  if (pos.length === 0 || neg.length === 0) return Number.NaN;
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

/** Bin edges at the reference quantiles, open at both ends so new data always fall in a bin. */
export function referenceEdges(reference: readonly number[], bins: number): number[] {
  return Array.from({ length: bins - 1 }, (_, k) => quantile(reference, (k + 1) / bins));
}

export function binShares(values: readonly number[], edges: readonly number[]): number[] {
  const counts = Array.from({ length: edges.length + 1 }, () => 0);
  for (const v of values) {
    const b = edges.filter((e) => v > e).length;
    counts[b] = (counts[b] ?? 0) + 1;
  }
  return counts.map((c) => c / Math.max(1, values.length));
}

/** Population stability index, sum of (a - e) ln(a / e), with a floor to avoid empty bins. */
export function psi(
  expected: readonly number[],
  actual: readonly number[],
  floor = 1e-4,
): { total: number; terms: number[] } {
  const terms = expected.map((e0, i) => {
    const e = Math.max(floor, e0);
    const a = Math.max(floor, actual[i] ?? 0);
    return (a - e) * Math.log(a / e);
  });
  return { total: terms.reduce((s, t) => s + t, 0), terms };
}

export interface KsResult {
  statistic: number;
  /** Location where the empirical distribution functions differ the most. */
  at: number;
  pValue: number;
}

/** Two-sample Kolmogorov-Smirnov test with the asymptotic Kolmogorov distribution. */
export function ksTwoSample(a: readonly number[], b: readonly number[]): KsResult {
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  const all = [...sa, ...sb].sort((x, y) => x - y);
  let i = 0;
  let j = 0;
  let best = 0;
  let at = all[0] ?? 0;
  for (const v of all) {
    while (i < sa.length && (sa[i] ?? 0) <= v) i += 1;
    while (j < sb.length && (sb[j] ?? 0) <= v) j += 1;
    const d = Math.abs(i / sa.length - j / sb.length);
    if (d > best) {
      best = d;
      at = v;
    }
  }
  const n = sa.length;
  const m = sb.length;
  const scale = Math.sqrt((n * m) / (n + m));
  return { statistic: best, at, pValue: Math.min(1, Math.max(0, 1 - kolmogorovCdf(best * scale))) };
}

/**
 * Bayes correction for label shift: posterior probabilities computed with
 * training priors are reweighted by the ratio of new to old class priors.
 */
export function adjustForLabelShift(
  probability: number,
  trainPrior: number,
  newPrior: number,
): number {
  const pos = probability * (newPrior / trainPrior);
  const neg = (1 - probability) * ((1 - newPrior) / (1 - trainPrior));
  return pos / (pos + neg);
}

/** Ratio of two normal densities, the importance weight p_new(x) / p_old(x). */
export function normalDensityRatio(
  x: number,
  oldMean: number,
  oldSd: number,
  newMean: number,
  newSd: number,
): number {
  const z0 = (x - oldMean) / oldSd;
  const z1 = (x - newMean) / newSd;
  return (oldSd / newSd) * Math.exp(-0.5 * z1 * z1 + 0.5 * z0 * z0);
}

/** Random permutation of 0..n-1 assigned to train, validation and test by the given shares. */
export function randomSplit(n: number, shares: [number, number, number], random: Random): number[] {
  const order = random.shuffle(Array.from({ length: n }, (_, i) => i));
  const nTrain = Math.round(n * shares[0]);
  const nValid = Math.round(n * shares[1]);
  const part = Array.from({ length: n }, () => 2);
  order.forEach((idx, k) => {
    part[idx] = k < nTrain ? 0 : k < nTrain + nValid ? 1 : 2;
  });
  return part;
}

/** Fold of each row: random, or stratified so every fold gets its share of each class. */
export function assignFolds(
  labels: readonly number[],
  folds: number,
  stratified: boolean,
  random: Random,
): number[] {
  const out = Array.from({ length: labels.length }, () => 0);
  if (!stratified) {
    random.shuffle(labels.map((_, i) => i)).forEach((idx, k) => {
      out[idx] = k % folds;
    });
    return out;
  }
  let offset = 0;
  for (const cls of [...new Set(labels)].sort()) {
    const rows = random.shuffle(labels.flatMap((l, i) => (l === cls ? [i] : [])));
    rows.forEach((idx, k) => {
      out[idx] = (k + offset) % folds;
    });
    offset += rows.length;
  }
  return out;
}
