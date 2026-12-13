import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  fitRandomIntercept,
  fitRandomInterceptLogistic,
  fitRandomSlope,
  iccAnova,
  poolingComparison,
  randomInterceptLogLikelihood,
  type GroupedData,
} from '../../../src/lib/regression/mixed.ts';

function simulate(
  seed: number,
  groups: number,
  size: number,
  tau: number,
  sigma: number,
  slopeSd = 0,
): GroupedData {
  const random = new Random(seed);
  const data: GroupedData = { x: [], y: [], group: [] };
  for (let j = 0; j < groups; j += 1) {
    const u = random.normal(0, tau);
    const v = random.normal(0, slopeSd);
    for (let i = 0; i < size; i += 1) {
      const x = random.uniform(0, 10);
      data.x.push(x);
      data.y.push(5 + u + (0.8 + v) * x + random.normal(0, sigma));
      data.group.push(j);
    }
  }
  return data;
}

describe('random intercept model', () => {
  const data = simulate(1, 40, 10, 2, 1);
  const reml = fitRandomIntercept(data, 'REML');
  const ml = fitRandomIntercept(data, 'ML');

  it('recovers the fixed effects and variance components', () => {
    expect(reml.slope).toBeCloseTo(0.8, 1);
    expect(reml.tau2).toBeGreaterThan(2);
    expect(reml.tau2).toBeLessThan(7);
    expect(reml.sigma2).toBeCloseTo(1, 0);
    expect(reml.icc).toBeCloseTo(reml.tau2 / (reml.tau2 + reml.sigma2), 12);
  });

  it('gives REML a residual variance at least as large as ML', () => {
    expect(reml.sigma2).toBeGreaterThan(ml.sigma2);
  });

  it('reaches a likelihood maximum under ML', () => {
    const best = randomInterceptLogLikelihood(data, ml.intercept, ml.slope, ml.tau2, ml.sigma2);
    expect(best).toBeCloseTo(ml.logLikelihood, 10);
    expect(
      randomInterceptLogLikelihood(data, ml.intercept, ml.slope, ml.tau2 * 1.2, ml.sigma2),
    ).toBeLessThan(best);
    expect(
      randomInterceptLogLikelihood(data, ml.intercept, ml.slope, ml.tau2, ml.sigma2 * 0.9),
    ).toBeLessThan(best);
  });

  it('shrinks group estimates between no pooling and complete pooling', () => {
    const small = simulate(2, 8, 3, 1, 2);
    const comparison = poolingComparison(small);
    comparison.partialPooling.forEach((p, j) => {
      const own = comparison.noPooling[j] ?? 0;
      const lower = Math.min(own, comparison.completePooling) - 0.5;
      const upper = Math.max(own, comparison.completePooling) + 0.5;
      expect(p).toBeGreaterThan(lower);
      expect(p).toBeLessThan(upper);
    });
    const fit = fitRandomIntercept(small);
    fit.shrinkage.forEach((s) => {
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThan(1);
    });
  });
});

describe('intraclass correlation and extensions', () => {
  it('matches the ANOVA estimator for balanced groups', () => {
    const groups = [
      [10, 11, 12],
      [20, 19, 21],
      [15, 16, 14],
    ];
    expect(iccAnova(groups)).toBeCloseTo((61 - 1) / (61 + 2 * 1), 10);
  });

  it('estimates the spread of random slopes', () => {
    const data = simulate(3, 40, 10, 1, 1, 0.4);
    const fit = fitRandomSlope(data, 400);
    expect(fit.slope).toBeCloseTo(0.8, 1);
    expect(Math.sqrt(fit.tauSlope)).toBeGreaterThan(0.2);
    expect(Math.sqrt(fit.tauSlope)).toBeLessThan(0.7);
    expect(fit.groupLines).toHaveLength(40);
  });

  it('fits a random intercept logistic model', () => {
    const random = new Random(6);
    const data: GroupedData = { x: [], y: [], group: [] };
    for (let j = 0; j < 40; j += 1) {
      const u = random.normal(0, 1);
      for (let i = 0; i < 30; i += 1) {
        const x = random.normal(0, 1);
        data.x.push(x);
        data.y.push(random.uniform() < 1 / (1 + Math.exp(-(-0.5 + 1 * x + u))) ? 1 : 0);
        data.group.push(j);
      }
    }
    const fit = fitRandomInterceptLogistic(data);
    expect(fit.slope).toBeCloseTo(1, 0);
    expect(fit.tau2).toBeGreaterThan(0.3);
    expect(fit.tau2).toBeLessThan(2.5);
  });
});
