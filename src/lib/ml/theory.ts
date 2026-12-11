import type { Random } from '../random/index.ts';

export interface Point2 {
  x: number;
  y: number;
}

export interface SeparatingLine {
  /** Unit normal (cos theta, sin theta): class 1 lies where normal . p > offset. */
  normal: [number, number];
  offset: number;
}

/**
 * Exact test of strict linear separability in the plane. A separating
 * direction, if any, fills an open arc of angles whose ends are directions
 * orthogonal to a difference p_i - p_j between points of opposite classes;
 * so testing one angle inside each arc between consecutive critical angles
 * decides the question without any tolerance on iterations.
 */
export function separatingLine(
  points: readonly Point2[],
  labels: readonly number[],
): SeparatingLine | null {
  const ones = points.filter((_, i) => labels[i] === 1);
  const zeros = points.filter((_, i) => labels[i] !== 1);
  if (ones.length === 0 || zeros.length === 0) {
    const all = points.map((p) => p.x);
    const shift = ones.length === 0 ? Math.max(...all, 0) + 1 : Math.min(...all, 0) - 1;
    return { normal: [1, 0], offset: shift };
  }
  const critical: number[] = [];
  for (const a of ones) {
    for (const b of zeros) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx === 0 && dy === 0) return null;
      const angle = Math.atan2(dy, dx) + Math.PI / 2;
      critical.push(mod2pi(angle), mod2pi(angle + Math.PI));
    }
  }
  critical.sort((a, b) => a - b);
  for (let i = 0; i < critical.length; i += 1) {
    const start = critical[i] ?? 0;
    const end = i + 1 < critical.length ? (critical[i + 1] ?? 0) : (critical[0] ?? 0) + 2 * Math.PI;
    if (end - start < 1e-12) continue;
    const theta = (start + end) / 2;
    const normal: [number, number] = [Math.cos(theta), Math.sin(theta)];
    const project = (p: Point2) => normal[0] * p.x + normal[1] * p.y;
    const lowestOne = Math.min(...ones.map(project));
    const highestZero = Math.max(...zeros.map(project));
    if (lowestOne > highestZero + 1e-12) return { normal, offset: (lowestOne + highestZero) / 2 };
  }
  return null;
}

function mod2pi(angle: number): number {
  const full = 2 * Math.PI;
  return ((angle % full) + full) % full;
}

/** All 2^n labelings of n points, in binary counting order. */
export function allLabelings(n: number): number[][] {
  return Array.from({ length: 2 ** n }, (_, code) =>
    Array.from({ length: n }, (_, i) => (code >> (n - 1 - i)) & 1),
  );
}

/** Whether the labels on points of the line are realized by an indicator of one interval. */
export function intervalRealizes(xs: readonly number[], labels: readonly number[]): boolean {
  const order = xs.map((x, i) => ({ x, label: labels[i] ?? 0 })).sort((a, b) => a.x - b.x);
  const positives = order.flatMap((item, i) => (item.label === 1 ? [i] : []));
  if (positives.length === 0) return true;
  const first = positives[0] ?? 0;
  const last = positives[positives.length - 1] ?? 0;
  return order.slice(first, last + 1).every((item) => item.label === 1);
}

/** Whether the labels are realized by a threshold classifier 1{x >= t}. */
export function thresholdRealizes(xs: readonly number[], labels: readonly number[]): boolean {
  const order = xs.map((x, i) => ({ x, label: labels[i] ?? 0 })).sort((a, b) => a.x - b.x);
  let seenOne = false;
  for (const item of order) {
    if (item.label === 1) seenOne = true;
    else if (seenOne) return false;
  }
  return true;
}

export type RademacherClass = 'umbrales' | 'intervalos' | 'todas';

/**
 * Supremum over the class of (1/n) sum sigma_i h(x_i) for one sign vector,
 * with h in {-1, 1} and the points in increasing order. Thresholds of either
 * orientation reduce to the largest gap between the sums to the right and
 * to the left of a cut; intervals reduce to the largest contiguous sum of
 * the signs (Kadane), since inside counts +1 and outside -1.
 */
export function rademacherSup(kind: RademacherClass, sigma: readonly number[]): number {
  const n = sigma.length;
  if (n === 0) return 0;
  const total = sigma.reduce((s, v) => s + v, 0);
  if (kind === 'todas') return 1;
  if (kind === 'umbrales') {
    let left = 0;
    let best = Math.abs(total);
    for (let k = 0; k < n; k += 1) {
      left += sigma[k] ?? 0;
      best = Math.max(best, Math.abs(total - 2 * left));
    }
    return best / n;
  }
  let bestSum = 0;
  let running = 0;
  for (const value of sigma) {
    running = Math.max(0, running + value);
    bestSum = Math.max(bestSum, running);
  }
  return (2 * bestSum - total) / n;
}

/** Monte Carlo estimate of the empirical Rademacher complexity on n distinct points. */
export function rademacherEstimate(
  kind: RademacherClass,
  n: number,
  draws: number,
  random: Random,
): number {
  let total = 0;
  for (let d = 0; d < draws; d += 1) {
    const sigma = Array.from({ length: n }, () => (random.uniform() < 0.5 ? -1 : 1));
    total += rademacherSup(kind, sigma);
  }
  return total / Math.max(1, draws);
}

/**
 * One run of learning a threshold 1{x >= theta} on [0, 1] from n uniform
 * points with the consistent rule "smallest positive example". Its true
 * error is the probability mass between the learned and the true threshold.
 */
export function thresholdTrial(
  random: Random,
  n: number,
  theta: number,
): { learned: number; error: number; sample: number[] } {
  const sample = Array.from({ length: n }, () => random.uniform());
  const positives = sample.filter((x) => x >= theta);
  const learned = positives.length === 0 ? 1 : Math.min(...positives);
  return { learned, error: learned - theta, sample };
}

/** Sample size that makes a consistent learner over a finite class (epsilon, delta) correct. */
export function finiteClassSampleSize(classSize: number, epsilon: number, delta: number): number {
  return Math.ceil((Math.log(classSize) + Math.log(1 / delta)) / epsilon);
}

/** Uniform deviation bound of a finite class by Hoeffding and the union bound. */
export function finiteClassBound(classSize: number, n: number, delta: number): number {
  return Math.sqrt((Math.log(classSize) + Math.log(2 / delta)) / (2 * n));
}

/** Classical VC bound sqrt((8/n) (d log(2 e n / d) + log(4 / delta))). */
export function vcBound(dimension: number, n: number, delta: number): number {
  return Math.sqrt(
    (8 / n) * (dimension * Math.log((2 * Math.E * n) / dimension) + Math.log(4 / delta)),
  );
}

/** Rademacher bound 2 R_n + sqrt(log(1 / delta) / (2 n)) for losses in [0, 1]. */
export function rademacherBound(complexity: number, n: number, delta: number): number {
  return 2 * complexity + Math.sqrt(Math.log(1 / delta) / (2 * n));
}

/**
 * Accuracy on the unseen points of fixed predictions, for every possible
 * labeling of those points. Whatever the predictions, the average is 1/2:
 * each labeling is matched by its complement.
 */
export function noFreeLunchAccuracies(predictions: readonly number[]): number[] {
  return allLabelings(predictions.length).map(
    (target) =>
      target.reduce((s, label, i) => s + (label === predictions[i] ? 1 : 0), 0) /
      Math.max(1, predictions.length),
  );
}
