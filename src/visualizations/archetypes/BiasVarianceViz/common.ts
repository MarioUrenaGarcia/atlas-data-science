import { TARGET_FUNCTIONS, regressionData, type RegressionData, type TargetFunctionId } from '../../../lib/ml/datasets.ts';
import { Random } from '../../../lib/random/index.ts';

/** Size of the held out set used to measure the test error. */
export const TEST_POINTS = 200;
/** Interval of the inputs in every regression view. */
export const UNIT: [number, number] = [0, 1];
/** Mixed into the seed so the test set is independent of the training set. */
const TEST_SALT = 0x51ed27;

export interface SplitData {
  train: RegressionData;
  test: RegressionData;
}

/** Training and test sets drawn from the same process with a reproducible seed. */
export function splitData(
  seed: number,
  target: TargetFunctionId,
  n: number,
  sigma: number,
): SplitData {
  const f = TARGET_FUNCTIONS[target];
  return {
    train: regressionData(new Random(seed), f, n, sigma),
    test: regressionData(new Random((seed ^ TEST_SALT) >>> 0), f, TEST_POINTS, sigma),
  };
}

export const TARGET_LABELS: Record<TargetFunctionId, { label: string; tex: string }> = {
  seno: { label: 'seno', tex: '\\sin(2\\pi x)' },
  cuadratica: { label: 'parábola', tex: '4(x - 0.5)^2 - 0.5' },
  escalon: { label: 'escalón', tex: '\\pm 0.6' },
  lineal: { label: 'recta', tex: '1.2x - 0.6' },
};

/** Piecewise linear interpolation of tabulated values, for curves over integer settings. */
export function interpolate(xs: readonly number[], ys: readonly number[]): (x: number) => number {
  return (x) => {
    if (xs.length === 0) return 0;
    if (x <= (xs[0] ?? 0)) return ys[0] ?? 0;
    for (let i = 1; i < xs.length; i += 1) {
      const x1 = xs[i] ?? 0;
      if (x <= x1) {
        const x0 = xs[i - 1] ?? 0;
        const t = (x - x0) / (x1 - x0 || 1);
        return (ys[i - 1] ?? 0) * (1 - t) + (ys[i] ?? 0) * t;
      }
    }
    return ys[ys.length - 1] ?? 0;
  };
}
