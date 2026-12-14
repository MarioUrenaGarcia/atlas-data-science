import type { Matrix } from '../../../lib/linalg/index.ts';

export type Point = [number, number];

/** Gram matrix of two standardized predictors with correlation rho. */
export function gram2(rho: number): Matrix {
  return [
    [1, rho],
    [rho, 1],
  ];
}

/** Value of the loss (1/2) (b - t)^T C (b - t) for the Gram matrix of correlation rho. */
export function quadraticLoss(b: Point, target: Point, rho: number): number {
  const d0 = b[0] - target[0];
  const d1 = b[1] - target[1];
  return 0.5 * (d0 * d0 + 2 * rho * d0 * d1 + d1 * d1);
}

/**
 * Points of the ellipse where the loss equals `level`. The Gram matrix of
 * two standardized predictors has eigenvalues 1 + rho and 1 - rho along
 * the diagonals, so the semiaxes are sqrt(2 level / (1 +- rho)).
 */
export function lossEllipse(target: Point, rho: number, level: number, count = 96): Point[] {
  const a = Math.sqrt((2 * Math.max(0, level)) / (1 + rho));
  const b = Math.sqrt((2 * Math.max(0, level)) / Math.max(1e-9, 1 - rho));
  const s = Math.SQRT1_2;
  return Array.from({ length: count + 1 }, (_, k) => {
    const phi = (2 * Math.PI * k) / count;
    const u = a * Math.cos(phi);
    const v = b * Math.sin(phi);
    return [target[0] + s * (u + v), target[1] + s * (u - v)];
  });
}

/**
 * Boundary of the region alpha |b|_1 + (1 - alpha)/2 ||b||^2 <= budget.
 * Along the direction (cos theta, sin theta) the penalty is
 * alpha r a + (1 - alpha) r^2 / 2 with a = |cos| + |sin|, so the radius
 * solves that quadratic; alpha = 1 gives the diamond and alpha = 0 the disc.
 */
export function penaltyRegion(alpha: number, budget: number, count = 240): Point[] {
  return Array.from({ length: count + 1 }, (_, k) => {
    const theta = (2 * Math.PI * k) / count;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const a = Math.abs(c) + Math.abs(s);
    const q = (1 - alpha) / 2;
    const r = q < 1e-12 ? budget / Math.max(1e-12, alpha * a) : (-alpha * a + Math.sqrt(alpha * alpha * a * a + 4 * q * budget)) / (2 * q);
    return [r * c, r * s];
  });
}

/** Coefficients that are exactly zero, to the precision of the solver. */
export const isZero = (value: number) => Math.abs(value) < 1e-9;

/** Largest lambda shown on the paths of the planes. */
export const PATH_LAMBDA_MAX = 30;
const PATH_POINTS = 90;

/**
 * Penalized estimates along a grid of lambdas from 0 up to the value where
 * the lasso part sets everything to zero (or PATH_LAMBDA_MAX for ridge),
 * log spaced so the early bend of the path is drawn smoothly.
 */
export function lambdaPathGrid(target: Point, rho: number, alpha: number): number[] {
  const ct = [target[0] + rho * target[1], rho * target[0] + target[1]];
  const zeroAt = alpha > 1e-9 ? Math.max(Math.abs(ct[0] ?? 0), Math.abs(ct[1] ?? 0)) / alpha : PATH_LAMBDA_MAX;
  const top = Math.min(PATH_LAMBDA_MAX, zeroAt * 1.02);
  return [0, ...Array.from({ length: PATH_POINTS }, (_, k) => top * 10 ** (-3 + (3 * k) / (PATH_POINTS - 1)))];
}

/**
 * Least squares points whose lasso estimate with budget s sits on a corner
 * of the diamond, one zone per corner. At the corner (s, 0) the optimality
 * conditions read C (t - b) = lambda (1, g) with |g| <= 1, and since (1, 1)
 * and (1, -1) are eigenvectors of the Gram matrix of two standardized
 * predictors, the zone is the right angle wedge spanned by those two
 * directions from the corner, whatever the correlation. `reach` is the
 * length of the drawn sides.
 */
export function cornerZones(s: number, reach = 12): Point[][] {
  const corners: [Point, Point, Point][] = [
    [[s, 0], [1, 1], [1, -1]],
    [[-s, 0], [-1, 1], [-1, -1]],
    [[0, s], [1, 1], [-1, 1]],
    [[0, -s], [1, -1], [-1, -1]],
  ];
  return corners.map(([c, d1, d2]) => [c, [c[0] + reach * d1[0], c[1] + reach * d1[1]], [c[0] + reach * (d1[0] + d2[0]), c[1] + reach * (d1[1] + d2[1])], [c[0] + reach * d2[0], c[1] + reach * d2[1]]]);
}
