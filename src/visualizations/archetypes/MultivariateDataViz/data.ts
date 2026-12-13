import { sampleMvn } from '../../../lib/distributions/multivariate.ts';
import type { Matrix, Vector } from '../../../lib/linalg/index.ts';
import { Random } from '../../../lib/random/index.ts';

/** Default population: three correlated measurements. */
export const DEFAULT_MEAN_3: Vector = [0, 0, 0];
export const DEFAULT_COVARIANCE_3: Matrix = [
  [1.5, 0.9, 0.4],
  [0.9, 1.2, 0.3],
  [0.4, 0.3, 0.6],
];
export const DEFAULT_MEAN_2: Vector = [0, 0];
export const DEFAULT_COVARIANCE_2: Matrix = [
  [2, 1.2],
  [1.2, 1],
];

/** n draws of N(μ, Σ), reproducible from the seed. */
export function drawSample(mean: Vector, covariance: Matrix, n: number, seed: number): Matrix {
  const random = new Random(seed);
  return Array.from({ length: n }, () => sampleMvn(random, mean, covariance));
}

export function formatVector(values: readonly number[], digits = 2): string {
  return `(${values.map((value) => value.toFixed(digits)).join(', ')})`;
}

/**
 * Covariance of a factor model with standardized variables: ΛΛᵀ off the
 * diagonal and 1 on it, the communality plus the unique variance.
 */
export function factorCovariance(loadings: Matrix): Matrix {
  return loadings.map((a, i) =>
    loadings.map((b, j) =>
      i === j ? 1 : a.reduce((sum, value, k) => sum + value * (b[k] ?? 0), 0),
    ),
  );
}

/** Default names x₁, x₂, ... for p variables. */
export function defaultNames(p: number): string[] {
  const subscripts = ['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈'];
  return Array.from({ length: p }, (_, j) => `x${subscripts[j] ?? String(j + 1)}`);
}

/**
 * Sample used by the principal component views: the explicit data, or n draws
 * of a factor model, or n draws of N(μ, Σ) with the three-variable defaults.
 */
export function principalSample(
  config: {
    datos?: number[][];
    cargasModelo?: number[][];
    media?: number[];
    covarianza?: number[][];
    n?: number;
  },
  seed: number,
  defaultN: number,
): Matrix {
  if (config.datos) return config.datos;
  const n = config.n ?? defaultN;
  if (config.cargasModelo) {
    const sigma = factorCovariance(config.cargasModelo);
    return drawSample(
      sigma.map(() => 0),
      sigma,
      n,
      seed,
    );
  }
  return drawSample(
    config.media ?? DEFAULT_MEAN_3,
    config.covarianza ?? DEFAULT_COVARIANCE_3,
    n,
    seed,
  );
}
