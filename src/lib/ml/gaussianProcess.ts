/**
 * Gaussian processes in one input dimension: covariance functions, exact
 * regression with Gaussian noise, the log marginal likelihood, samples from the
 * prior and the posterior, binary classification with the Laplace
 * approximation and a sparse approximation with inducing points.
 */
import { cholesky } from '../linalg/index.ts';
import type { Random } from '../random/index.ts';

export type KernelId = 'rbf' | 'matern32' | 'matern52' | 'periodica' | 'lineal' | 'racional';

export interface KernelParams {
  /** Length scale l. */
  lengthScale: number;
  /** Signal variance sigma_f^2. */
  variance: number;
  /** Period p of the periodic kernel. */
  period?: number;
  /** Shape alpha of the rational quadratic kernel. */
  alpha?: number;
}

export type Kernel = (a: number, b: number) => number;

/** Covariance function k(a, b) of the given family. */
export function kernel(id: KernelId, params: KernelParams): Kernel {
  const { lengthScale: l, variance: s2 } = params;
  switch (id) {
    case 'rbf':
      return (a, b) => s2 * Math.exp(-((a - b) ** 2) / (2 * l * l));
    case 'matern32':
      return (a, b) => {
        const r = (Math.sqrt(3) * Math.abs(a - b)) / l;
        return s2 * (1 + r) * Math.exp(-r);
      };
    case 'matern52':
      return (a, b) => {
        const r = (Math.sqrt(5) * Math.abs(a - b)) / l;
        return s2 * (1 + r + (r * r) / 3) * Math.exp(-r);
      };
    case 'periodica': {
      const p = params.period ?? 1;
      return (a, b) =>
        s2 * Math.exp((-2 * Math.sin((Math.PI * Math.abs(a - b)) / p) ** 2) / (l * l));
    }
    case 'lineal':
      return (a, b) => s2 * a * b;
    case 'racional': {
      const alpha = params.alpha ?? 1;
      return (a, b) => s2 * (1 + (a - b) ** 2 / (2 * alpha * l * l)) ** -alpha;
    }
  }
}

/** Gram matrix K[i][j] = k(xs[i], ys[j]). */
export function gram(k: Kernel, xs: readonly number[], ys: readonly number[]): number[][] {
  return xs.map((a) => ys.map((b) => k(a, b)));
}

/** Small value added to the diagonal so Cholesky succeeds on nearly singular matrices. */
export const JITTER = 1e-9;

function withDiagonal(matrix: number[][], value: number): number[][] {
  return matrix.map((row, i) => row.map((v, j) => (i === j ? v + value : v)));
}

/** Cholesky factor with increasing jitter until it exists. */
function stableCholesky(matrix: number[][]): number[][] {
  let jitter = JITTER;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const factor = cholesky(withDiagonal(matrix, jitter));
    if (factor) return factor;
    jitter *= 10;
  }
  throw new Error('La matriz de covarianza no es definida positiva.');
}

/** Solves L y = b for lower-triangular L. */
function forward(L: number[][], b: readonly number[]): number[] {
  const y: number[] = [];
  for (let i = 0; i < b.length; i += 1) {
    let s = b[i] ?? 0;
    for (let j = 0; j < i; j += 1) s -= (L[i]?.[j] ?? 0) * (y[j] ?? 0);
    y.push(s / (L[i]?.[i] ?? 1));
  }
  return y;
}

/** Solves L^T x = y for lower-triangular L. */
function backward(L: number[][], y: readonly number[]): number[] {
  const n = y.length;
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let s = y[i] ?? 0;
    for (let j = i + 1; j < n; j += 1) s -= (L[j]?.[i] ?? 0) * (x[j] ?? 0);
    x[i] = s / (L[i]?.[i] ?? 1);
  }
  return x;
}

export interface GpPosterior {
  mean: number[];
  /** Posterior variance of the latent function at each test point. */
  variance: number[];
  /** Log marginal likelihood log p(y | X) of the training data. */
  logMarginal: number;
}

/**
 * Exact GP regression: posterior mean and variance of f at the test points
 * given noisy observations y = f(x) + e, e ~ N(0, noise).
 */
export function gpRegression(
  k: Kernel,
  xTrain: readonly number[],
  yTrain: readonly number[],
  xTest: readonly number[],
  noise: number,
): GpPosterior {
  const n = xTrain.length;
  if (n === 0) {
    return { mean: xTest.map(() => 0), variance: xTest.map((x) => k(x, x)), logMarginal: 0 };
  }
  const L = stableCholesky(withDiagonal(gram(k, xTrain, xTrain), noise));
  const alpha = backward(L, forward(L, yTrain));
  const mean: number[] = [];
  const variance: number[] = [];
  for (const x of xTest) {
    const ks = xTrain.map((xi) => k(x, xi));
    mean.push(ks.reduce((s, v, i) => s + v * (alpha[i] ?? 0), 0));
    const v = forward(L, ks);
    variance.push(Math.max(0, k(x, x) - v.reduce((s, vi) => s + vi * vi, 0)));
  }
  const fit = yTrain.reduce((s, y, i) => s + y * (alpha[i] ?? 0), 0);
  const logDet = L.reduce((s, row, i) => s + Math.log(row[i] ?? 1), 0);
  const logMarginal = -0.5 * fit - logDet - (n / 2) * Math.log(2 * Math.PI);
  return { mean, variance, logMarginal };
}

/** Draws functions on the grid xs from N(mean, K), with K the kernel matrix minus a correction. */
export function sampleFunctions(
  random: Random,
  mean: readonly number[],
  covariance: number[][],
  count: number,
): number[][] {
  const L = stableCholesky(covariance);
  return Array.from({ length: count }, () => {
    const z = mean.map(() => random.normal());
    return mean.map((m, i) => m + (L[i] ?? []).reduce((s, v, j) => s + v * (z[j] ?? 0), 0));
  });
}

/** Full posterior covariance on the test grid, for drawing posterior samples. */
export function posteriorCovariance(
  k: Kernel,
  xTrain: readonly number[],
  xTest: readonly number[],
  noise: number,
): number[][] {
  const prior = gram(k, xTest, xTest);
  if (xTrain.length === 0) return prior;
  const L = stableCholesky(withDiagonal(gram(k, xTrain, xTrain), noise));
  const V = xTest.map((x) =>
    forward(
      L,
      xTrain.map((xi) => k(x, xi)),
    ),
  );
  return prior.map((row, i) =>
    row.map((v, j) => v - (V[i] ?? []).reduce((s, a, t) => s + a * (V[j]?.[t] ?? 0), 0)),
  );
}

/* ------------------------------------------------------------------ */
/* Classification with the Laplace approximation                       */
/* ------------------------------------------------------------------ */

export const logistic = (z: number) => 1 / (1 + Math.exp(-z));

export interface GpClassification {
  /** Mode of the latent function at the training points. */
  latentMode: number[];
  /** Predictive mean and variance of the latent function at the test points. */
  mean: number[];
  variance: number[];
  /** Averaged predictive probability P(y = 1 | x) with the probit approximation. */
  probability: number[];
  iterations: number;
}

/**
 * Binary GP classification with logistic likelihood and labels in {-1, +1}:
 * Newton's method finds the mode of p(f | y) (Rasmussen and Williams,
 * algorithm 3.1) and predictions integrate the logistic over the Gaussian
 * approximation with the probit trick.
 */
export function gpClassification(
  k: Kernel,
  xTrain: readonly number[],
  labels: readonly number[],
  xTest: readonly number[],
  maxIterations = 50,
): GpClassification {
  const n = xTrain.length;
  const K = gram(k, xTrain, xTrain);
  let f = new Array<number>(n).fill(0);
  let iterations = 0;
  let L: number[][] = [];
  let sqrtW: number[] = [];
  for (; iterations < maxIterations; iterations += 1) {
    const pi = f.map((fi) => logistic(fi));
    const grad = labels.map((y, i) => (y + 1) / 2 - (pi[i] ?? 0));
    const W = pi.map((p) => p * (1 - p));
    sqrtW = W.map(Math.sqrt);
    const B = K.map((row, i) =>
      row.map((v, j) => (i === j ? 1 : 0) + (sqrtW[i] ?? 0) * v * (sqrtW[j] ?? 0)),
    );
    L = stableCholesky(B);
    const b = f.map((fi, i) => (W[i] ?? 0) * fi + (grad[i] ?? 0));
    const Kb = K.map((row) => row.reduce((s, v, j) => s + v * (b[j] ?? 0), 0));
    const inner = backward(
      L,
      forward(
        L,
        Kb.map((v, i) => (sqrtW[i] ?? 0) * v),
      ),
    );
    const a = b.map((bi, i) => bi - (sqrtW[i] ?? 0) * (inner[i] ?? 0));
    const next = K.map((row) => row.reduce((s, v, j) => s + v * (a[j] ?? 0), 0));
    const change = Math.max(...next.map((v, i) => Math.abs(v - (f[i] ?? 0))));
    f = next;
    if (change < 1e-8) {
      iterations += 1;
      break;
    }
  }
  const grad = labels.map((y, i) => (y + 1) / 2 - logistic(f[i] ?? 0));
  const mean: number[] = [];
  const variance: number[] = [];
  const probability: number[] = [];
  for (const x of xTest) {
    const ks = xTrain.map((xi) => k(x, xi));
    const m = ks.reduce((s, v, i) => s + v * (grad[i] ?? 0), 0);
    const v = forward(
      L,
      ks.map((ki, i) => (sqrtW[i] ?? 0) * ki),
    );
    const s2 = Math.max(0, k(x, x) - v.reduce((s, vi) => s + vi * vi, 0));
    mean.push(m);
    variance.push(s2);
    probability.push(logistic(m / Math.sqrt(1 + (Math.PI * s2) / 8)));
  }
  return { latentMode: f, mean, variance, probability, iterations };
}

/* ------------------------------------------------------------------ */
/* Sparse approximation                                                */
/* ------------------------------------------------------------------ */

/**
 * Subset-of-regressors (DTC mean) approximation with m inducing inputs z: the
 * cost depends on m instead of n. Returns the approximate posterior mean and
 * the DTC variance at the test points.
 */
export function sparseGpRegression(
  k: Kernel,
  xTrain: readonly number[],
  yTrain: readonly number[],
  inducing: readonly number[],
  xTest: readonly number[],
  noise: number,
): { mean: number[]; variance: number[] } {
  if (inducing.length === 0)
    return { mean: xTest.map(() => 0), variance: xTest.map((x) => k(x, x)) };
  const Kmm = withDiagonal(gram(k, inducing, inducing), 1e-8);
  const Kmn = gram(k, inducing, xTrain);
  // Sigma = (Kmm + Kmn Knm / noise)^-1; the mean is Ksm Sigma Kmn y / noise.
  const A = Kmm.map((row, i) =>
    row.map(
      (v, j) => v + (Kmn[i] ?? []).reduce((s, a, t) => s + a * (Kmn[j]?.[t] ?? 0), 0) / noise,
    ),
  );
  const LA = stableCholesky(A);
  const LK = stableCholesky(Kmm);
  const rhs = (Kmn as number[][]).map(
    (row) => row.reduce((s, v, t) => s + v * (yTrain[t] ?? 0), 0) / noise,
  );
  const w = backward(LA, forward(LA, rhs));
  const mean: number[] = [];
  const variance: number[] = [];
  for (const x of xTest) {
    const ksm = inducing.map((z) => k(x, z));
    mean.push(ksm.reduce((s, v, i) => s + v * (w[i] ?? 0), 0));
    const q = forward(LK, ksm).reduce((s, v) => s + v * v, 0);
    const sigma = forward(LA, ksm).reduce((s, v) => s + v * v, 0);
    variance.push(Math.max(0, k(x, x) - q + sigma));
  }
  return { mean, variance };
}

/** Evenly spaced grid of n + 1 points on [a, b]. */
export function linspace(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
