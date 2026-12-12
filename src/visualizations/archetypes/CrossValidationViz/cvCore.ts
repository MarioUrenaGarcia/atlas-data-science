import { TARGET_FUNCTIONS, regressionData, type RegressionData } from '../../../lib/ml/datasets.ts';
import { fitPolynomial, knnRegress, meanSquaredError, predict } from '../../../lib/ml/regression.ts';
import { Random } from '../../../lib/random/index.ts';

export const UNIT: [number, number] = [0, 1];
const TEST_SALT = 0x2c71;
export const TEST_SIZE = 400;

export type ModelKind = { kind: 'polinomio'; degree: number } | { kind: 'vecinos'; k: number };

/** Fitted prediction function of a model on the training indices. */
export function fitModel(data: RegressionData, train: readonly number[], model: ModelKind): (x: number) => number {
  const x = train.map((i) => data.x[i] ?? 0);
  const y = train.map((i) => data.y[i] ?? 0);
  if (model.kind === 'polinomio') {
    const fit = fitPolynomial(x, y, model.degree, UNIT);
    return (value) => predict(fit, value);
  }
  return knnRegress(x, y, model.k);
}

export function errorOn(data: RegressionData, indices: readonly number[], f: (x: number) => number): number {
  return meanSquaredError(
    f,
    indices.map((i) => data.x[i] ?? 0),
    indices.map((i) => data.y[i] ?? 0),
  );
}

/** Validation error of each fold, training on the others. */
export function foldErrors(
  data: RegressionData,
  assignment: readonly number[],
  folds: number,
  model: ModelKind,
): number[] {
  return Array.from({ length: folds }, (_, f) => {
    const train = assignment.flatMap((a, i) => (a !== f ? [i] : []));
    const valid = assignment.flatMap((a, i) => (a === f ? [i] : []));
    if (valid.length === 0 || train.length === 0) return 0;
    return errorOn(data, valid, fitModel(data, train, model));
  });
}

export function sineData(seed: number, n: number, sigma: number): RegressionData {
  return regressionData(new Random(seed), TARGET_FUNCTIONS.seno, n, sigma);
}

/** Large independent sample of the same process, standing for the true risk. */
export function sineTest(seed: number, sigma: number): RegressionData {
  return regressionData(new Random((seed ^ TEST_SALT) >>> 0), TARGET_FUNCTIONS.seno, TEST_SIZE, sigma);
}

export function meanAndSd(values: readonly number[]): { mean: number; sd: number } {
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / Math.max(1, n);
  const sd = n < 2 ? 0 : Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
  return { mean, sd };
}
