import { identity, inverse, multiply, multiplyVector, transpose, type Matrix, type Vector } from '../linalg/index.ts';

/**
 * Columns centered and scaled to unit variance (divisor n), with y centered.
 * Penalized fits work on this scale so the penalty treats every predictor
 * alike and the intercept, the mean of y, stays unpenalized.
 */
export interface Standardized {
  x: Matrix;
  y: Vector;
  means: Vector;
  scales: Vector;
  yMean: number;
}

export function standardize(columns: readonly (readonly number[])[], y: readonly number[]): Standardized {
  const n = y.length;
  const means = columns.map((c) => c.reduce((s, v) => s + v, 0) / n);
  const scales = columns.map((c, j) => Math.sqrt(c.reduce((s, v) => s + (v - (means[j] ?? 0)) ** 2, 0) / n) || 1);
  const yMean = y.reduce((s, v) => s + v, 0) / n;
  const x = Array.from({ length: n }, (_, i) => columns.map((c, j) => ((c[i] ?? 0) - (means[j] ?? 0)) / (scales[j] ?? 1)));
  return { x, y: y.map((v) => v - yMean), means, scales, yMean };
}

/** Coefficients on the original scale of the predictors, intercept first. */
export function unstandardize(s: Standardized, beta: readonly number[]): Vector {
  const slopes = beta.map((b, j) => b / (s.scales[j] ?? 1));
  const intercept = s.yMean - slopes.reduce((t, b, j) => t + b * (s.means[j] ?? 0), 0);
  return [intercept, ...slopes];
}

/**
 * Ridge estimate (X^T X + n lambda I)^(-1) X^T y on standardized data, the
 * minimizer of (1/2n) ||y - X b||^2 + (lambda/2) ||b||^2. The penalty is
 * scaled by n so that lambda keeps its meaning when n changes, the same
 * convention as the lasso below.
 */
export function ridge(x: Matrix, y: readonly number[], lambda: number): Vector {
  const n = x.length;
  const p = x[0]?.length ?? 0;
  const xt = transpose(x);
  const gram = multiply(xt, x).map((row, i) => row.map((v, j) => v + (i === j ? n * lambda : 0)));
  const inv = inverse(gram) ?? identity(p);
  return multiplyVector(inv, multiplyVector(xt, [...y]));
}

/** Effective degrees of freedom of ridge, sum d_j^2 / (d_j^2 + n lambda) over the eigenvalues of X^T X. */
export function ridgeDegreesOfFreedom(x: Matrix, lambda: number): number {
  const n = x.length;
  const xt = transpose(x);
  const gram = multiply(xt, x);
  const shifted = gram.map((row, i) => row.map((v, j) => v + (i === j ? n * lambda : 0)));
  const inv = inverse(shifted);
  if (!inv) return gram.length;
  const product = multiply(gram, inv);
  return product.reduce((s, row, i) => s + (row[i] ?? 0), 0);
}

export function softThreshold(z: number, gamma: number): number {
  if (z > gamma) return z - gamma;
  if (z < -gamma) return z + gamma;
  return 0;
}

export interface ElasticNetOptions {
  /** Mix between the lasso (1) and ridge (0) penalties. */
  alpha?: number;
  /** Weight of each coefficient in the L1 part; adaptive lasso uses 1 / |b_ols|. */
  penaltyFactors?: readonly number[];
  maxIterations?: number;
  tolerance?: number;
  warmStart?: readonly number[];
}

/**
 * Coordinate descent for the elastic net
 * (1/2n) ||y - X b||^2 + lambda (alpha sum w_j |b_j| + (1 - alpha)/2 ||b||^2)
 * on standardized columns. Each update solves the one dimensional problem
 * exactly with a soft threshold, the reason the lasso sets coefficients
 * exactly to zero.
 */
export function elasticNet(x: Matrix, y: readonly number[], lambda: number, options: ElasticNetOptions = {}): Vector {
  const { alpha = 1, penaltyFactors, maxIterations = 1000, tolerance = 1e-9, warmStart } = options;
  const n = x.length;
  const p = x[0]?.length ?? 0;
  const beta = warmStart ? [...warmStart] : Array.from({ length: p }, () => 0);
  const columnSquares = Array.from({ length: p }, (_, j) => x.reduce((s, row) => s + (row[j] ?? 0) ** 2, 0) / n);
  const residual = y.map((v, i) => v - (x[i] ?? []).reduce((s, value, j) => s + value * (beta[j] ?? 0), 0));
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    let largest = 0;
    for (let j = 0; j < p; j += 1) {
      const old = beta[j] ?? 0;
      let rho = 0;
      for (let i = 0; i < n; i += 1) rho += (x[i]?.[j] ?? 0) * ((residual[i] ?? 0) + (x[i]?.[j] ?? 0) * old);
      rho /= n;
      const weight = penaltyFactors?.[j] ?? 1;
      const updated = softThreshold(rho, lambda * alpha * weight) / ((columnSquares[j] ?? 1) + lambda * (1 - alpha));
      if (updated !== old) {
        for (let i = 0; i < n; i += 1) residual[i] = (residual[i] ?? 0) - (x[i]?.[j] ?? 0) * (updated - old);
        beta[j] = updated;
        largest = Math.max(largest, Math.abs(updated - old));
      }
    }
    if (largest < tolerance) break;
  }
  return beta;
}

export function lasso(x: Matrix, y: readonly number[], lambda: number, options: Omit<ElasticNetOptions, 'alpha'> = {}): Vector {
  return elasticNet(x, y, lambda, { ...options, alpha: 1 });
}

/** Smallest lambda at which every lasso coefficient is zero: max_j |x_j^T y| / (n alpha). */
export function lambdaMax(x: Matrix, y: readonly number[], alpha = 1): number {
  const n = x.length;
  const p = x[0]?.length ?? 0;
  let top = 0;
  for (let j = 0; j < p; j += 1) top = Math.max(top, Math.abs(x.reduce((s, row, i) => s + (row[j] ?? 0) * (y[i] ?? 0), 0)) / n);
  return top / Math.max(1e-12, alpha);
}

/** Log spaced grid of lambdas from lambdaMax down to ratio * lambdaMax. */
export function lambdaGrid(max: number, count: number, ratio = 1e-3): number[] {
  return Array.from({ length: count }, (_, k) => max * ratio ** (k / Math.max(1, count - 1)));
}

/** Coefficients along a decreasing lambda grid, each fit warm started from the previous one. */
export function regularizationPath(
  x: Matrix,
  y: readonly number[],
  lambdas: readonly number[],
  penalty: 'ridge' | 'lasso' | 'elastic',
  alpha = 0.5,
): Vector[] {
  let previous: Vector | undefined;
  return lambdas.map((lambda) => {
    const beta =
      penalty === 'ridge'
        ? ridge(x, y, lambda)
        : elasticNet(x, y, lambda, { alpha: penalty === 'lasso' ? 1 : alpha, warmStart: previous });
    previous = beta;
    return beta;
  });
}

/**
 * Group lasso by block coordinate descent with the penalty
 * lambda sum_g sqrt(|g|) ||b_g||, for orthonormal style groups updated by
 * a proximal gradient step per block. Whole groups enter or leave together.
 */
export function groupLasso(
  x: Matrix,
  y: readonly number[],
  groups: readonly (readonly number[])[],
  lambda: number,
  maxIterations = 500,
): Vector {
  const n = x.length;
  const p = x[0]?.length ?? 0;
  const beta = Array.from({ length: p }, () => 0);
  const residual = [...y];
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    let change = 0;
    for (const group of groups) {
      // Step size from the largest column scale of the group keeps the block update a contraction.
      const step = 1 / Math.max(1e-12, ...group.map((j) => x.reduce((s, row) => s + (row[j] ?? 0) ** 2, 0) / n)) / group.length;
      const old = group.map((j) => beta[j] ?? 0);
      const gradient = group.map((j) => -x.reduce((s, row, i) => s + (row[j] ?? 0) * (residual[i] ?? 0), 0) / n);
      const z = old.map((b, k) => b - step * (gradient[k] ?? 0));
      const size = Math.hypot(...z);
      const shrink = size === 0 ? 0 : Math.max(0, 1 - (step * lambda * Math.sqrt(group.length)) / size);
      group.forEach((j, k) => {
        const updated = shrink * (z[k] ?? 0);
        const delta = updated - (old[k] ?? 0);
        if (delta !== 0) {
          for (let i = 0; i < n; i += 1) residual[i] = (residual[i] ?? 0) - (x[i]?.[j] ?? 0) * delta;
          beta[j] = updated;
          change = Math.max(change, Math.abs(delta));
        }
      });
    }
    if (change < 1e-10) break;
  }
  return beta;
}

export interface LarsStep {
  /** Coefficients at the end of the step. */
  beta: Vector;
  /** Variables in the active set after the step. */
  active: number[];
  /** Largest absolute correlation with the residual at the start of the step. */
  correlation: number;
}

/**
 * Least angle regression: start from zero, move the coefficients of the
 * active set along the equiangular direction until another variable has
 * the same correlation with the residual, then add it. Each step is
 * returned so the path can be drawn; with the lasso modification omitted
 * it is the plain LARS path.
 */
export function lars(x: Matrix, y: readonly number[], maxSteps?: number): LarsStep[] {
  const n = x.length;
  const p = x[0]?.length ?? 0;
  const steps: LarsStep[] = [];
  let beta = Array.from({ length: p }, () => 0);
  const active: number[] = [];
  const limit = Math.min(maxSteps ?? p, p, n - 1);
  for (let step = 0; step < limit; step += 1) {
    const residual = y.map((v, i) => v - (x[i] ?? []).reduce((s, value, j) => s + value * (beta[j] ?? 0), 0));
    const c = Array.from({ length: p }, (_, j) => x.reduce((s, row, i) => s + (row[j] ?? 0) * (residual[i] ?? 0), 0));
    const big = Math.max(...c.map(Math.abs));
    if (big < 1e-12) break;
    if (active.length === 0) active.push(c.map(Math.abs).indexOf(big));
    const signs = active.map((j) => Math.sign(c[j] ?? 0));
    const xa = x.map((row) => active.map((j, k) => (row[j] ?? 0) * (signs[k] ?? 1)));
    const gramInverse = inverse(multiply(transpose(xa), xa));
    if (!gramInverse) break;
    const ones = active.map(() => 1);
    const w0 = multiplyVector(gramInverse, ones);
    const aScale = 1 / Math.sqrt(ones.reduce((s, _, k) => s + (w0[k] ?? 0), 0));
    const w = w0.map((v) => v * aScale);
    const u = xa.map((row) => row.reduce((s, v, k) => s + v * (w[k] ?? 0), 0));
    const a = Array.from({ length: p }, (_, j) => x.reduce((s, row, i) => s + (row[j] ?? 0) * (u[i] ?? 0), 0));
    let gamma = big / aScale;
    let entering = -1;
    for (let j = 0; j < p; j += 1) {
      if (active.includes(j)) continue;
      for (const candidate of [(big - (c[j] ?? 0)) / (aScale - (a[j] ?? 0)), (big + (c[j] ?? 0)) / (aScale + (a[j] ?? 0))]) {
        if (candidate > 1e-12 && candidate < gamma) {
          gamma = candidate;
          entering = j;
        }
      }
    }
    beta = beta.map((b, j) => {
      const k = active.indexOf(j);
      return k < 0 ? b : b + gamma * (w[k] ?? 0) * (signs[k] ?? 1);
    });
    steps.push({ beta: [...beta], active: [...active], correlation: big });
    if (entering < 0) break;
    active.push(entering);
  }
  return steps;
}

/** Mean squared error of a fitted coefficient vector on standardized data. */
export function meanSquaredErrorOf(x: Matrix, y: readonly number[], beta: readonly number[]): number {
  return x.reduce((s, row, i) => s + ((y[i] ?? 0) - row.reduce((t, v, j) => t + v * (beta[j] ?? 0), 0)) ** 2, 0) / Math.max(1, x.length);
}
