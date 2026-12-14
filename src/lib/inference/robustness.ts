import type { Random } from '../random/index.ts';
import { mean, median, quantile, standardDeviation, trimmedMean } from '../stats/index.ts';
import { DEFAULT_TUNING, MAD_TO_SD, psi, robustScale, type LossId } from './robust.ts';

/** IRLS weight w(u) = psi(u)/u, with w(0) = 1. */
export function irlsWeight(loss: LossId, u: number, k: number): number {
  if (u === 0) return 1;
  return psi(loss, u, k) / u;
}

export interface LocationStep {
  estimate: number;
  weights: number[];
}

/**
 * Iterations of the M-estimate of location with fixed scale (normalized MAD),
 * starting at `start` (the median by default). Entry 0 is the starting point.
 */
export function mLocationTrace(
  data: readonly number[],
  loss: LossId,
  k: number = DEFAULT_TUNING[loss],
  iterations = 12,
  start: number = median(data),
  scale: number = robustScale(data),
): LocationStep[] {
  const steps: LocationStep[] = [];
  let m = start;
  for (let it = 0; it <= iterations; it += 1) {
    const weights = data.map((x) => irlsWeight(loss, (x - m) / scale, k));
    steps.push({ estimate: m, weights });
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) break;
    m = data.reduce((s, x, i) => s + (weights[i] as number) * x, 0) / total;
  }
  return steps;
}

/** Location estimators compared in the contamination and influence views. */
export type LocationEstimator = 'media' | 'mediana' | 'recortada' | 'huber' | 'tukey';

export function locationEstimate(id: LocationEstimator, data: readonly number[]): number {
  switch (id) {
    case 'media':
      return mean(data);
    case 'mediana':
      return median(data);
    case 'recortada':
      return trimmedMean(data, 0.1);
    case 'huber':
    case 'tukey': {
      const trace = mLocationTrace(data, id, DEFAULT_TUNING[id], 60);
      return (trace[trace.length - 1] as LocationStep).estimate;
    }
  }
}

export type ScaleEstimator = 'desviacion' | 'ric' | 'mad';

export function scaleEstimate(id: ScaleEstimator, data: readonly number[]): number {
  switch (id) {
    case 'desviacion':
      return standardDeviation(data);
    case 'ric':
      // The interquartile range of N(0, 1) is 1.349.
      return (quantile(data, 0.75) - quantile(data, 0.25)) / 1.349;
    case 'mad': {
      const center = median(data);
      return MAD_TO_SD * median(data.map((x) => Math.abs(x - center)));
    }
  }
}

/** Sensitivity curve SC(z) = (n + 1)(T(x_1..x_n, z) - T(x_1..x_n)). */
export function sensitivityCurve(
  data: readonly number[],
  estimator: (x: readonly number[]) => number,
  z: number,
): number {
  return (data.length + 1) * (estimator([...data, z]) - estimator(data));
}

export interface Line {
  intercept: number;
  slope: number;
}

/** Weighted least squares line. */
export function weightedLine(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
): Line {
  let sw = 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < x.length; i += 1) {
    sw += w[i] as number;
    sx += (w[i] as number) * (x[i] as number);
    sy += (w[i] as number) * (y[i] as number);
  }
  const mx = sx / sw;
  const my = sy / sw;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < x.length; i += 1) {
    const dx = (x[i] as number) - mx;
    sxy += (w[i] as number) * dx * ((y[i] as number) - my);
    sxx += (w[i] as number) * dx * dx;
  }
  const slope = sxx > 0 ? sxy / sxx : 0;
  return { intercept: my - slope * mx, slope };
}

/** Least absolute deviations line by IRLS (weights 1/|r|), a robust start for M-regression. */
export function ladLine(x: readonly number[], y: readonly number[], iterations = 50): Line {
  let line = weightedLine(
    x,
    y,
    x.map(() => 1),
  );
  for (let it = 0; it < iterations; it += 1) {
    const w = x.map(
      (xi, i) => 1 / Math.max(1e-6, Math.abs((y[i] as number) - line.intercept - line.slope * xi)),
    );
    line = weightedLine(x, y, w);
  }
  return line;
}

export interface RegressionStep {
  line: Line;
  weights: number[];
  scale: number;
}

/**
 * M-regression by iteratively reweighted least squares. Each step rescales
 * the residuals with the normalized MAD and recomputes the weights psi(u)/u.
 * Entry 0 is the starting line with its weights.
 */
export function mRegressionTrace(
  x: readonly number[],
  y: readonly number[],
  loss: LossId,
  start: Line,
  k: number = DEFAULT_TUNING[loss],
  iterations = 15,
): RegressionStep[] {
  const steps: RegressionStep[] = [];
  let line = start;
  for (let it = 0; it <= iterations; it += 1) {
    const residuals = x.map((xi, i) => (y[i] as number) - line.intercept - line.slope * xi);
    const scale = robustScale(residuals);
    const weights = residuals.map((r) => irlsWeight(loss, r / scale, k));
    steps.push({ line, weights, scale });
    if (weights.reduce((a, b) => a + b, 0) <= 0) break;
    line = weightedLine(x, y, weights);
  }
  return steps;
}

export interface RansacStep {
  pair: [number, number];
  line: Line;
  inliers: number;
  best: Line;
  bestInliers: number;
  bestPair: [number, number];
}

/** RANSAC for a line: random pairs, inliers within `threshold`, keep the largest consensus. */
export function ransacTrace(
  g: Random,
  x: readonly number[],
  y: readonly number[],
  iterations: number,
  threshold: number,
): RansacStep[] {
  const n = x.length;
  const steps: RansacStep[] = [];
  let best: Line = { intercept: 0, slope: 0 };
  let bestInliers = -1;
  let bestPair: [number, number] = [0, 1];
  for (let it = 0; it < iterations; it += 1) {
    const i = g.int(0, n - 1);
    let j = g.int(0, n - 2);
    if (j >= i) j += 1;
    const dx = (x[j] as number) - (x[i] as number);
    const slope = dx === 0 ? 0 : ((y[j] as number) - (y[i] as number)) / dx;
    const line = { intercept: (y[i] as number) - slope * (x[i] as number), slope };
    const inliers = x.filter(
      (xi, k) => Math.abs((y[k] as number) - line.intercept - line.slope * xi) <= threshold,
    ).length;
    if (inliers > bestInliers) {
      best = line;
      bestInliers = inliers;
      bestPair = [i, j];
    }
    steps.push({ pair: [i, j], line, inliers, best, bestInliers, bestPair });
  }
  return steps;
}

/** Iterations RANSAC needs to draw an all-inlier sample of size s with probability p. */
export function ransacIterations(inlierRatio: number, sampleSize: number, p: number): number {
  return Math.ceil(Math.log(1 - p) / Math.log(1 - inlierRatio ** sampleSize));
}

export interface Gaussian2 {
  center: [number, number];
  /** Covariance [sxx, sxy, syy]. */
  cov: [number, number, number];
}

export function gaussian2(points: readonly (readonly [number, number])[]): Gaussian2 {
  const n = points.length;
  const cx = points.reduce((s, p) => s + p[0], 0) / n;
  const cy = points.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const [a, b] of points) {
    sxx += (a - cx) ** 2;
    sxy += (a - cx) * (b - cy);
    syy += (b - cy) ** 2;
  }
  const d = Math.max(1, n - 1);
  return { center: [cx, cy], cov: [sxx / d, sxy / d, syy / d] };
}

export function determinant2(g: Gaussian2): number {
  return g.cov[0] * g.cov[2] - g.cov[1] ** 2;
}

/** Squared Mahalanobis distance of a point to a bivariate gaussian. */
export function mahalanobis2(g: Gaussian2, p: readonly [number, number]): number {
  const [a, b, c] = g.cov;
  const det = a * c - b * b;
  const dx = p[0] - g.center[0];
  const dy = p[1] - g.center[1];
  return (c * dx * dx - 2 * b * dx * dy + a * dy * dy) / det;
}

export interface McdStep {
  subset: number[];
  fit: Gaussian2;
  determinant: number;
}

/**
 * C-steps of the minimum covariance determinant estimator (Rousseeuw and Van
 * Driessen): from a subset of h points, keep the h points with the smallest
 * Mahalanobis distances to its mean and covariance. The determinant never
 * increases. Entry 0 is the starting subset.
 */
export function mcdTrace(
  points: readonly (readonly [number, number])[],
  h: number,
  start: readonly number[],
  steps = 8,
): McdStep[] {
  const out: McdStep[] = [];
  let subset = [...start];
  for (let it = 0; it <= steps; it += 1) {
    const fit = gaussian2(subset.map((i) => points[i] as [number, number]));
    out.push({ subset, fit, determinant: determinant2(fit) });
    const order = points
      .map((p, i) => ({ i, d: mahalanobis2(fit, p) }))
      .sort((u, v) => u.d - v.d)
      .slice(0, h)
      .map((e) => e.i)
      .sort((u, v) => u - v);
    subset = order;
  }
  return out;
}
