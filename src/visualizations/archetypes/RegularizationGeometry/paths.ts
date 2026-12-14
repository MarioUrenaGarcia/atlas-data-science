import type { Matrix, Vector } from '../../../lib/linalg/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { ols } from '../../../lib/regression/linear.ts';
import { lambdaGrid, lambdaMax, regularizationPath, standardize } from '../../../lib/regression/regularization.ts';
import type { Penalty } from './schema.ts';

/** True coefficients of the eight predictors: four matter, four are noise. */
export const PATH_BETAS: readonly number[] = [3, -2, 1.5, 0, 0, 1, 0, 0];
export const PATH_GRID_SIZE = 60;
/** Range of log10 lambda for ridge, whose coefficients never reach zero. */
export const RIDGE_LOG_RANGE: [number, number] = [-3, 3];

export interface PathData {
  x: Matrix;
  y: Vector;
  /** True coefficients on the standardized scale of each predictor. */
  truth: number[];
  leastSquares: number[];
  lambdas: number[];
  betas: Vector[];
}

/**
 * Eight predictors with common correlation rho, built as sqrt(rho) times a
 * shared factor plus sqrt(1 - rho) times their own noise, and the
 * coefficients of the chosen penalty along a log spaced grid of lambdas,
 * from the largest to the smallest.
 */
export function pathData(seed: number, n: number, rho: number, sigma: number, penalty: Penalty, alpha: number): PathData {
  const random = new Random(seed);
  const shared = Array.from({ length: n }, () => random.normal(0, 1));
  const columns = PATH_BETAS.map(() => shared.map((z) => Math.sqrt(rho) * z + Math.sqrt(1 - rho) * random.normal(0, 1)));
  const y = shared.map((_, i) => PATH_BETAS.reduce((s, b, j) => s + b * (columns[j]?.[i] ?? 0), 0) + random.normal(0, sigma));
  const s = standardize(columns, y);
  const mix = penalty === 'lasso' ? 1 : alpha;
  const lambdas =
    penalty === 'ridge'
      ? Array.from({ length: PATH_GRID_SIZE }, (_, k) => 10 ** (RIDGE_LOG_RANGE[1] - ((RIDGE_LOG_RANGE[1] - RIDGE_LOG_RANGE[0]) * k) / (PATH_GRID_SIZE - 1)))
      : lambdaGrid(lambdaMax(s.x, s.y, mix), PATH_GRID_SIZE, 1e-3);
  const betas = regularizationPath(s.x, s.y, lambdas, penalty === 'elastic-net' ? 'elastic' : penalty, mix);
  const full = ols(s.x, s.y, false);
  return {
    x: s.x,
    y: s.y,
    truth: PATH_BETAS.map((b, j) => b * (s.scales[j] ?? 1)),
    leastSquares: full?.coefficients ?? PATH_BETAS.map(() => 0),
    lambdas,
    betas,
  };
}
