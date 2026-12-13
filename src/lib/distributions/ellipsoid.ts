import { eigenSymmetric, type Matrix } from '../linalg/index.ts';
import { chiSquare } from './continuous.ts';

export type Triple = [number, number, number];

export interface Ellipsoid {
  center: Triple;
  /** Semi-axis lengths, from the longest to the shortest. */
  radii: Triple;
  /** Unit directions of the semi-axes, in the same order as radii. */
  axes: [Triple, Triple, Triple];
}

/**
 * Region {x : (x - μ)ᵀ Σ⁻¹ (x - μ) ≤ c} of a trivariate normal that holds the
 * given probability. The squared Mahalanobis distance follows a chi-square
 * with 3 degrees of freedom, so c is its quantile, and each semi-axis is
 * sqrt(c λᵢ) along the eigenvector of λᵢ.
 */
export function normalEllipsoid(
  center: Triple,
  covariance: Matrix,
  probability: number,
): Ellipsoid {
  if (!(probability > 0 && probability < 1)) {
    throw new RangeError('La probabilidad del elipsoide debe estar entre 0 y 1, sin incluirlos.');
  }
  const c = chiSquare(3).quantile(probability);
  const { values, vectors } = eigenSymmetric(covariance);
  const column = (k: number): Triple => [
    vectors[0]?.[k] ?? 0,
    vectors[1]?.[k] ?? 0,
    vectors[2]?.[k] ?? 0,
  ];
  const radius = (k: number) => Math.sqrt(Math.max(0, c * (values[k] ?? 0)));
  return {
    center,
    radii: [radius(0), radius(1), radius(2)],
    axes: [column(0), column(1), column(2)],
  };
}
