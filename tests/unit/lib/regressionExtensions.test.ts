import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  backfitGam,
  betaRegression,
  bSplineBasis,
  checkLoss,
  clampedKnots,
  demingRegression,
  levenbergMarquardt,
  marsForward,
  naturalSplineBasis,
  partialLeastSquares,
  penalizedSpline,
  principalComponentsRegression,
  quantileRegression,
  tobit,
  totalLeastSquares,
  truncatedPowerBasis,
} from '../../../src/lib/regression/extensions.ts';
import { designMatrix, ols } from '../../../src/lib/regression/linear.ts';

describe('quantile regression', () => {
  it('gives the sample median for an intercept only model', () => {
    const y = [1, 2, 3, 10, 50];
    const beta = quantileRegression(
      y.map(() => [1]),
      y,
      0.5,
    );
    expect(beta[0]).toBeCloseTo(3, 3);
    expect(checkLoss(-2, 0.9)).toBeCloseTo(0.2, 12);
    expect(checkLoss(2, 0.9)).toBeCloseTo(1.8, 12);
  });

  it('fans out with heteroscedastic noise', () => {
    const random = new Random(1);
    const x = Array.from({ length: 400 }, () => random.uniform(0, 10));
    const y = x.map((v) => 2 + v + random.normal(0, 0.2 + 0.3 * v));
    const X = designMatrix([x]);
    const low = quantileRegression(X, y, 0.1);
    const high = quantileRegression(X, y, 0.9);
    expect((high[1] ?? 0) - (low[1] ?? 0)).toBeGreaterThan(0.4);
    const below =
      y.filter((v, i) => v < (high[0] ?? 0) + (high[1] ?? 0) * (x[i] ?? 0)).length / y.length;
    expect(below).toBeCloseTo(0.9, 1);
  });
});

describe('nonlinear least squares', () => {
  it('recovers an exponential decay', () => {
    const x = Array.from({ length: 20 }, (_, i) => i / 2);
    const model = (t: number, theta: readonly number[]) =>
      (theta[0] ?? 0) * Math.exp(-(theta[1] ?? 0) * t);
    const y = x.map((t) => model(t, [5, 0.7]));
    const fit = levenbergMarquardt(model, x, y, [1, 0.1]);
    expect(fit.theta[0]).toBeCloseTo(5, 6);
    expect(fit.theta[1]).toBeCloseTo(0.7, 6);
    expect(fit.rss).toBeLessThan(1e-12);
  });
});

describe('splines', () => {
  it('builds bases whose B-splines add up to one', () => {
    const knots = clampedKnots(0, 1, 4);
    for (const x of [0, 0.13, 0.5, 0.99, 1]) {
      expect(bSplineBasis(x, knots, 3).reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    }
    expect(bSplineBasis(0.3, knots, 3)).toHaveLength(8);
    expect(truncatedPowerBasis(2, [1, 3], 3)).toEqual([1, 2, 4, 8, 1, 0]);
  });

  it('makes natural splines linear beyond the last knot', () => {
    const knots = [0, 1, 2, 3];
    const f = (x: number) =>
      naturalSplineBasis(x, knots).reduce((s, v, j) => s + v * [1, 2, 3, -4][j]!, 0);
    const d1 = f(5) - f(4);
    const d2 = f(6) - f(5);
    expect(d2).toBeCloseTo(d1, 9);
    expect(naturalSplineBasis(1.5, knots)).toHaveLength(4);
  });

  it('trades fidelity for smoothness with lambda', () => {
    const random = new Random(2);
    const x = Array.from({ length: 100 }, (_, i) => i / 99);
    const y = x.map((v) => Math.sin(2 * Math.PI * v) + random.normal(0, 0.3));
    const rough = penalizedSpline(x, y, 1e-4);
    const smooth = penalizedSpline(x, y, 100);
    expect(rough.effectiveDf).toBeGreaterThan(smooth.effectiveDf);
    expect(smooth.effectiveDf).toBeGreaterThan(1.9);
    const rss = (f: number[]) => f.reduce((s, v, i) => s + (v - (y[i] ?? 0)) ** 2, 0);
    expect(rss(rough.fitted)).toBeLessThan(rss(smooth.fitted));
    const huge = penalizedSpline(x, y, 1e9);
    const line = ols(designMatrix([x]), y);
    expect(huge.predict(0.5)).toBeCloseTo(
      (line?.coefficients[0] ?? 0) + (line?.coefficients[1] ?? 0) * 0.5,
      2,
    );
  });

  it('separates additive components by backfitting', () => {
    const random = new Random(3);
    const x1 = Array.from({ length: 300 }, () => random.uniform(0, 1));
    const x2 = Array.from({ length: 300 }, () => random.uniform(0, 1));
    const y = x1.map(
      (v, i) => 1 + Math.sin(2 * Math.PI * v) + 2 * (x2[i] ?? 0) ** 2 + random.normal(0, 0.1),
    );
    const gam = backfitGam([x1, x2], y, 1);
    const rss = gam.fitted.reduce((s, v, i) => s + (v - (y[i] ?? 0)) ** 2, 0) / y.length;
    expect(rss).toBeLessThan(0.03);
    const at = (j: number, target: number) => {
      const column = j === 0 ? x1 : x2;
      let best = 0;
      column.forEach((v, i) => {
        if (Math.abs(v - target) < Math.abs((column[best] ?? 0) - target)) best = i;
      });
      return gam.components[j]?.[best] ?? 0;
    };
    expect(at(0, 0.25) - at(0, 0.75)).toBeCloseTo(2, 0);
  });

  it('finds the kink of a hinge function', () => {
    const x = Array.from({ length: 41 }, (_, i) => i / 4);
    const y = x.map((v) => 1 + 2 * Math.max(0, v - 6));
    const mars = marsForward([x], y, 1);
    expect(mars.terms[0]?.knot).toBe(6);
    expect(mars.rss[0]).toBeLessThan(1e-12);
  });
});

describe('errors in variables and limited responses', () => {
  it('agrees between Deming with delta 1 and total least squares', () => {
    const x = [1, 2, 3, 4, 5, 6];
    const y = [1.2, 1.9, 3.3, 3.8, 5.2, 5.9];
    const a = demingRegression(x, y, 1);
    const b = totalLeastSquares(x, y);
    expect(a.slope).toBeCloseTo(b.slope, 9);
    const ordinary = ols(designMatrix([x]), y)?.coefficients[1] ?? 0;
    expect(a.slope).toBeGreaterThan(ordinary);
  });

  it('corrects the attenuation of OLS under censoring', () => {
    const random = new Random(4);
    const x = Array.from({ length: 500 }, () => random.uniform(-2, 2));
    const y = x.map((v) => Math.max(0, 0.5 + 1 * v + random.normal(0, 1)));
    const fit = tobit(x, y, 0);
    expect(fit.slope).toBeCloseTo(1, 0);
    expect(fit.sigma).toBeCloseTo(1, 0);
    expect(ols(designMatrix([x]), y)?.coefficients[1] ?? 0).toBeLessThan(fit.slope);
  });

  it('fits a beta regression for proportions', () => {
    const random = new Random(5);
    const x = Array.from({ length: 400 }, () => random.uniform(-1, 1));
    const y = x.map((v) => {
      const mu = 1 / (1 + Math.exp(-(0.3 + 1.2 * v)));
      return Math.min(0.999, Math.max(0.001, random.beta(mu * 20, (1 - mu) * 20)));
    });
    const fit = betaRegression(x, y);
    expect(fit.slope).toBeCloseTo(1.2, 0);
    expect(fit.phi).toBeGreaterThan(10);
  });
});

describe('component based regression', () => {
  const random = new Random(6);
  const z = Array.from({ length: 200 }, () => random.normal(0, 1));
  const a = z.map((v) => v + random.normal(0, 0.1));
  const b = z.map((v) => v + random.normal(0, 0.1));
  const c = Array.from({ length: 200 }, () => random.normal(0, 1));
  const y = z.map((v, i) => 2 * v + 0.5 * (c[i] ?? 0) + random.normal(0, 0.3));

  it('reaches OLS with all components', () => {
    const full = ols(designMatrix([a, b, c]), y);
    const pcr = principalComponentsRegression([a, b, c], y, 3);
    const pls = partialLeastSquares([a, b, c], y, 3);
    pcr.coefficients.forEach((v, j) => expect(v).toBeCloseTo(full?.coefficients[j + 1] ?? 0, 6));
    pls.coefficients.forEach((v, j) => expect(v).toBeCloseTo(full?.coefficients[j + 1] ?? 0, 6));
    expect(pcr.explainedVariance.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 10);
  });

  it('with one component, PLS fits better than PCR when the top component is not the predictive one', () => {
    const rss = (coef: number[], intercept: number) =>
      y.reduce(
        (s, v, i) =>
          s +
          (v -
            intercept -
            (coef[0] ?? 0) * (a[i] ?? 0) -
            (coef[1] ?? 0) * (b[i] ?? 0) -
            (coef[2] ?? 0) * (c[i] ?? 0)) **
            2,
        0,
      );
    const pcr = principalComponentsRegression([a, b, c], y, 1);
    const pls = partialLeastSquares([a, b, c], y, 1);
    expect(rss(pls.coefficients, pls.intercept)).toBeLessThanOrEqual(
      rss(pcr.coefficients, pcr.intercept) + 1e-9,
    );
  });
});
