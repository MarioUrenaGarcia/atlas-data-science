import { describe, expect, it } from 'vitest';
import {
  gmmObjective,
  mEstimateLocation,
  minimize1d,
  mObjective,
  normalProfileLogLikelihood,
  optimalWeight,
  pearsonDispersion,
  poissonMoments,
  psi,
  rho,
} from '../../../src/lib/inference/robust.ts';
import {
  jamesStein,
  jamesSteinRisk,
  jamesSteinToMean,
  shrinkageMse,
} from '../../../src/lib/inference/shrinkage.ts';
import { mean, median } from '../../../src/lib/stats/index.ts';

describe('loss functions', () => {
  it('Huber is quadratic inside k and linear outside', () => {
    expect(rho('huber', 1, 1.345)).toBeCloseTo(0.5, 12);
    expect(rho('huber', 3, 1.345)).toBeCloseTo(1.345 * 3 - 1.345 ** 2 / 2, 12);
    expect(psi('huber', 3, 1.345)).toBe(1.345);
    expect(psi('huber', -0.5, 1.345)).toBe(-0.5);
  });

  it('Tukey biweight ignores residuals beyond c', () => {
    expect(psi('tukey', 5, 4.685)).toBe(0);
    expect(rho('tukey', 10, 4.685)).toBeCloseTo(4.685 ** 2 / 6, 12);
    expect(psi('tukey', 1, 4.685)).toBeCloseTo((1 - 1 / 4.685 ** 2) ** 2, 12);
  });
});

describe('location M-estimates', () => {
  const data = [9.8, 10.1, 10.0, 9.9, 10.2, 25];

  it('squared and absolute losses give the mean and the median', () => {
    expect(mEstimateLocation(data, 'cuadratica')).toBeCloseTo(mean(data), 12);
    expect(mEstimateLocation(data, 'absoluta')).toBeCloseTo(median(data), 12);
  });

  it('Huber and Tukey resist the outlier and solve the estimating equation', () => {
    const scale = 0.2;
    for (const loss of ['huber', 'tukey'] as const) {
      const k = loss === 'huber' ? 1.345 : 4.685;
      const m = mEstimateLocation(data, loss, k, scale);
      expect(Math.abs(m - 10)).toBeLessThan(0.2);
      const equation = data.reduce((acc, x) => acc + psi(loss, (x - m) / scale, k), 0);
      expect(Math.abs(equation)).toBeLessThan(1e-6);
    }
  });

  it('the estimate minimizes the objective', () => {
    const scale = 0.2;
    const m = mEstimateLocation(data, 'huber', 1.345, scale);
    const at = mObjective(data, m, 'huber', 1.345, scale);
    expect(at).toBeLessThan(mObjective(data, m + 0.01, 'huber', 1.345, scale));
    expect(at).toBeLessThan(mObjective(data, m - 0.01, 'huber', 1.345, scale));
  });
});

describe('James-Stein', () => {
  it('shrinks by 1 - (p - 2) sigma2 / ||x||^2', () => {
    const x = [1, 2, 2, 0, -1];
    const { estimate, factor } = jamesStein(x);
    expect(factor).toBeCloseTo(1 - 3 / 10, 12);
    expect(estimate[1]).toBeCloseTo(1.4, 12);
  });

  it('positive part never reverses the sign', () => {
    const { factor } = jamesStein([0.1, -0.2, 0.1, 0.3]);
    expect(factor).toBe(0);
    expect(jamesStein([0.1, -0.2, 0.1, 0.3], 1, 0, false).factor).toBeLessThan(0);
  });

  it('shrinks toward a target', () => {
    const { estimate } = jamesStein([5, 7, 9], 1, 7);
    expect(estimate[1]).toBe(7);
    expect(estimate[0]).toBeCloseTo(7 - 2 * (1 - 1 / 8), 12);
  });
});

describe('shrinkage toward the mean', () => {
  it('uses p - 3 and keeps the grand mean fixed', () => {
    const x = [1, 3, 5, 7];
    const { estimate, factor } = jamesSteinToMean(x);
    expect(factor).toBeCloseTo(1 - 1 / 20, 12);
    expect(mean(estimate)).toBeCloseTo(4, 12);
  });

  it('shrinkage mse is variance at c = 1 and squared distance at c = 0', () => {
    expect(shrinkageMse(1, 5, 2, 0.4)).toBeCloseTo(0.4, 12);
    expect(shrinkageMse(0, 5, 2, 0.4)).toBeCloseTo(9, 12);
  });
});

describe('profile likelihood, dispersion and GMM', () => {
  it('the normal profile likelihood peaks at the sample mean', () => {
    const data = [2, 4, 4, 5, 7];
    const m = mean(data);
    expect(normalProfileLogLikelihood(data, m)).toBeGreaterThan(
      normalProfileLogLikelihood(data, m + 0.1),
    );
    expect(normalProfileLogLikelihood(data, m)).toBeGreaterThan(
      normalProfileLogLikelihood(data, m - 0.1),
    );
  });

  it('Pearson dispersion is the variance over the mean', () => {
    const counts = [0, 2, 4, 6, 8];
    expect(pearsonDispersion(counts)).toBeCloseTo(10 / 4, 12);
  });

  it('moment conditions vanish for matching data and GMM recovers lambda', () => {
    const data = [1, 3, 2, 2, 0, 4, 2, 1, 3, 2];
    const [g1] = poissonMoments(data, mean(data));
    expect(g1).toBeCloseTo(0, 12);
    const first = minimize1d((l) => gmmObjective(data, l, [1, 0, 0, 1]), 0.01, 10);
    const w = optimalWeight(data, first);
    const second = minimize1d((l) => gmmObjective(data, l, w), 0.01, 10);
    expect(Math.abs(second - mean(data))).toBeLessThan(0.5);
  });

  it('minimize1d finds the vertex of a parabola', () => {
    expect(minimize1d((v) => (v - 1.234) ** 2, -5, 5)).toBeCloseTo(1.234, 6);
  });
});

describe('exact James-Stein risk', () => {
  it('equals 2 at the origin and approaches p far away', () => {
    expect(jamesSteinRisk(5, 0)).toBeCloseTo(2, 10);
    expect(jamesSteinRisk(20, 0)).toBeCloseTo(2, 10);
    expect(jamesSteinRisk(5, 40)).toBeGreaterThan(4.9);
    expect(jamesSteinRisk(5, 40)).toBeLessThan(5);
  });
});
