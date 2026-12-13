import { cholesky, type Matrix } from '../linalg/index.ts';
import type { Random } from '../random/index.ts';

/**
 * Covariance kernels and exact sampling of centered Gaussian processes on a
 * finite grid: the vector (X_{t_1}, ..., X_{t_m}) is multivariate normal with
 * covariance K(t_i, t_j), so a Cholesky factor turns independent normals into
 * a draw of the whole path.
 */

export const KERNEL_IDS = [
  'cuadratico-exponencial',
  'exponencial',
  'browniano',
  'periodico',
] as const;

export type KernelId = (typeof KERNEL_IDS)[number];

export interface KernelParameters {
  /** Length scale l: how far apart two times can be and still be strongly correlated. */
  length: number;
  /** Marginal variance s^2 (the Brownian kernel uses it as the diffusion coefficient). */
  variance: number;
  /** Period of the periodic kernel. */
  period: number;
}

export const DEFAULT_KERNEL_PARAMETERS: KernelParameters = { length: 0.5, variance: 1, period: 1 };

/**
 * K(s, t) for each kernel:
 * squared exponential s^2 exp(-(s - t)^2 / (2 l^2)), exponential (stationary
 * Ornstein-Uhlenbeck) s^2 exp(-|s - t| / l), Brownian s^2 min(s, t) and
 * periodic s^2 exp(-2 sin^2(pi |s - t| / period) / l^2).
 */
export function kernelValue(
  kernel: KernelId,
  s: number,
  t: number,
  parameters: KernelParameters = DEFAULT_KERNEL_PARAMETERS,
): number {
  const { length, variance, period } = parameters;
  const h = Math.abs(s - t);
  switch (kernel) {
    case 'cuadratico-exponencial':
      return variance * Math.exp(-(h * h) / (2 * length * length));
    case 'exponencial':
      return variance * Math.exp(-h / length);
    case 'browniano':
      return variance * Math.max(0, Math.min(s, t));
    case 'periodico': {
      const sine = Math.sin((Math.PI * h) / period);
      return variance * Math.exp((-2 * sine * sine) / (length * length));
    }
  }
}

export function covarianceMatrix(
  times: readonly number[],
  kernel: KernelId,
  parameters: KernelParameters = DEFAULT_KERNEL_PARAMETERS,
): Matrix {
  return times.map((s) => times.map((t) => kernelValue(kernel, s, t, parameters)));
}

const INITIAL_JITTER = 1e-9;
const MAX_JITTER = 1e-2;

/**
 * Cholesky factor of a covariance matrix, adding a small multiple of the
 * identity when rounding makes a smooth kernel numerically singular. The
 * jitter grows tenfold until the factorization succeeds.
 */
export function stableCholesky(matrix: Matrix): Matrix {
  const scale = Math.max(1e-12, ...matrix.map((row, i) => row[i] ?? 0));
  for (let jitter = INITIAL_JITTER; jitter <= MAX_JITTER; jitter *= 10) {
    const shifted = matrix.map((row, i) =>
      row.map((value, j) => (i === j ? value + jitter * scale : value)),
    );
    const factor = cholesky(shifted);
    if (factor) return factor;
  }
  throw new Error('La matriz de covarianza no es semidefinida positiva.');
}

/** `count` independent draws of the process on the grid `times`. */
export function sampleGaussianProcess(
  times: readonly number[],
  kernel: KernelId,
  parameters: KernelParameters,
  count: number,
  random: Random,
): Float64Array[] {
  const factor = stableCholesky(covarianceMatrix(times, kernel, parameters));
  const m = times.length;
  return Array.from({ length: count }, () => {
    const z = Array.from({ length: m }, () => random.normal());
    const path = new Float64Array(m);
    for (let i = 0; i < m; i += 1) {
      const row = factor[i] ?? [];
      let value = 0;
      for (let j = 0; j <= i; j += 1) value += (row[j] ?? 0) * (z[j] ?? 0);
      path[i] = value;
    }
    return path;
  });
}

/** Evenly spaced grid of `points` times on [start, end]. */
export function timeGrid(start: number, end: number, points: number): number[] {
  return Array.from({ length: points }, (_, i) => start + ((end - start) * i) / (points - 1));
}
