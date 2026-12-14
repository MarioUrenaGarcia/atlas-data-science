import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { Random } from '../../../lib/random/index.ts';

/** Coefficients of the predictors that matter; every later predictor is pure noise. */
export const OVERFIT_BETAS: readonly number[] = [1.5, -1, 0.5];
export const OVERFIT_INTERCEPT = 2;
export const TEST_SIZE = 200;

export interface OverfitStep {
  p: number;
  trainMse: number;
  testMse: number;
  r2: number;
  adjustedR2: number;
  trainFitted: number[];
  testFitted: number[];
}

export interface OverfitData {
  trainY: number[];
  testY: number[];
  steps: OverfitStep[];
}

/**
 * One training sample of size n and one test sample from the same model,
 * with n - 3 independent standard normal predictors of which only the first
 * three matter, and the least squares fits with the first p of them for
 * every p from 1 to n - 3.
 */
export function overfitData(seed: number, n: number, sigma: number): OverfitData {
  const random = new Random(seed);
  const pMax = n - 3;
  const draw = (m: number) => {
    const columns = Array.from({ length: pMax }, () => Array.from({ length: m }, () => random.normal(0, 1)));
    const y = Array.from({ length: m }, (_, i) => OVERFIT_INTERCEPT + OVERFIT_BETAS.reduce((s, b, j) => s + b * (columns[j]?.[i] ?? 0), 0) + random.normal(0, sigma));
    return { columns, y };
  };
  const train = draw(n);
  const test = draw(TEST_SIZE);
  const meanY = train.y.reduce((s, v) => s + v, 0) / n;
  const total = train.y.reduce((s, v) => s + (v - meanY) ** 2, 0);
  const steps = Array.from({ length: pMax }, (_, k): OverfitStep => {
    const p = k + 1;
    const fit = ols(designMatrix(train.columns.slice(0, p)), train.y);
    const coefficients = fit?.coefficients ?? [];
    const predict = (columns: number[][], i: number) => coefficients.reduce((s, b, j) => s + b * (j === 0 ? 1 : (columns[j - 1]?.[i] ?? 0)), 0);
    const trainFitted = train.y.map((_, i) => predict(train.columns, i));
    const testFitted = test.y.map((_, i) => predict(test.columns, i));
    const rss = train.y.reduce((s, v, i) => s + (v - (trainFitted[i] ?? 0)) ** 2, 0);
    const r2 = 1 - rss / total;
    return {
      p,
      trainMse: rss / n,
      testMse: test.y.reduce((s, v, i) => s + (v - (testFitted[i] ?? 0)) ** 2, 0) / TEST_SIZE,
      r2,
      adjustedR2: 1 - ((1 - r2) * (n - 1)) / (n - p - 1),
      trainFitted,
      testFitted,
    };
  });
  return { trainY: train.y, testY: test.y, steps };
}
