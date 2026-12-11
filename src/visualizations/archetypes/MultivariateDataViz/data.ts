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
