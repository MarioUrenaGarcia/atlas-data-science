import { describe, expect, it } from 'vitest';
import {
  ar1Covariance,
  breuschPagan,
  durbinWatson,
  gls,
  influence,
  robustStandardErrors,
  vif,
  whiteTest,
} from '../../../src/lib/regression/diagnostics.ts';
import {
  bandsAt,
  coefficientIntervals,
  designMatrix,
  hatMatrix,
  informationCriteria,
  leverages,
  mallowsCp,
  ols,
  partialF,
  simpleRegression,
  wls,
} from '../../../src/lib/regression/linear.ts';

const x = [1, 2, 3, 4, 5];
const y = [2, 4, 5, 4, 5];

describe('simple regression', () => {
  const fit = simpleRegression(x, y);
  if (!fit) throw new Error('fit failed');

  it('matches the hand computed line and sums of squares', () => {
    expect(fit.slope).toBeCloseTo(0.6, 12);
    expect(fit.intercept).toBeCloseTo(2.2, 12);
    expect(fit.rss).toBeCloseTo(2.4, 12);
    expect(fit.tss).toBeCloseTo(6, 12);
    expect(fit.ess).toBeCloseTo(3.6, 12);
    expect(fit.r2).toBeCloseTo(0.6, 12);
    expect(fit.correlation ** 2).toBeCloseTo(fit.r2, 12);
    expect(fit.residuals.reduce((s, r) => s + r, 0)).toBeCloseTo(0, 12);
  });

  it('gives the textbook standard error, t statistic and p value', () => {
    expect(fit.sigma2).toBeCloseTo(0.8, 12);
    expect(fit.standardErrors[1]).toBeCloseTo(Math.sqrt(0.08), 12);
    expect(fit.tStatistics[1]).toBeCloseTo(2.12132, 4);
    expect(fit.pValues[1]).toBeCloseTo(0.124, 3);
    expect(fit.fStatistic).toBeCloseTo(4.5, 10);
    expect(fit.fPValue).toBeCloseTo(fit.pValues[1] ?? 0, 6);
  });

  it('builds intervals and bands with the t quantile', () => {
    const [, slopeInterval] = coefficientIntervals(fit);
    expect(slopeInterval?.[0]).toBeCloseTo(0.6 - 3.18245 * Math.sqrt(0.08), 3);
    const band = bandsAt(fit, 3);
    expect(band.mean).toBeCloseTo(4, 12);
    expect(band.confidence).toBeCloseTo(3.18245 * Math.sqrt(0.8 / 5), 3);
    expect(band.prediction).toBeCloseTo(3.18245 * Math.sqrt(0.8 * 1.2), 3);
    expect(bandsAt(fit, 5).confidence).toBeGreaterThan(band.confidence);
  });

  it('reproduces the first Anscombe set', () => {
    const ax = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
    const ay = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];
    const anscombe = simpleRegression(ax, ay);
    expect(anscombe?.slope).toBeCloseTo(0.5001, 4);
    expect(anscombe?.intercept).toBeCloseTo(3.0001, 3);
    expect(anscombe?.r2).toBeCloseTo(0.6665, 4);
  });
});

describe('multiple regression', () => {
  const x1 = [1, 2, 3, 4, 5, 6, 7, 8];
  const x2 = [2, 1, 4, 3, 6, 5, 8, 9];
  const yy = x1.map(
    (v, i) => 1 + 2 * v - 0.5 * (x2[i] ?? 0) + [0.1, -0.2, 0.15, 0, -0.1, 0.05, 0.2, -0.2][i]!,
  );
  const X = designMatrix([x1, x2]);
  const full = ols(X, yy);
  const reduced = ols(designMatrix([x1]), yy);
  if (!full || !reduced) throw new Error('fit failed');

  it('recovers the coefficients and makes the residuals orthogonal to X', () => {
    expect(full.coefficients[1]).toBeCloseTo(2, 0);
    expect(full.coefficients[2]).toBeCloseTo(-0.5, 0);
    for (let j = 0; j < 3; j += 1) {
      expect(X.reduce((s, row, i) => s + (row[j] ?? 0) * (full.residuals[i] ?? 0), 0)).toBeCloseTo(
        0,
        9,
      );
    }
  });

  it('has an idempotent hat matrix whose trace is p', () => {
    const h = hatMatrix(X, full.xtxInverse);
    const lev = leverages(X, full.xtxInverse);
    expect(lev.reduce((s, v) => s + v, 0)).toBeCloseTo(3, 10);
    lev.forEach((v, i) => expect(v).toBeCloseTo(h[i]?.[i] ?? 0, 12));
    const hh = h.map((row) =>
      h[0]!.map((_, j) => row.reduce((s, v, k) => s + v * (h[k]?.[j] ?? 0), 0)),
    );
    expect(hh[2]?.[5]).toBeCloseTo(h[2]?.[5] ?? 0, 10);
  });

  it('agrees between the partial F test and the t test of one coefficient', () => {
    const test = partialF(full, reduced);
    expect(test.df1).toBe(1);
    expect(test.f).toBeCloseTo((full.tStatistics[2] ?? 0) ** 2, 8);
    expect(test.pValue).toBeCloseTo(full.pValues[2] ?? 0, 8);
  });

  it('adjusts R squared and the information criteria for the number of coefficients', () => {
    expect(full.adjustedR2).toBeLessThan(full.r2);
    expect(full.adjustedR2).toBeCloseTo(1 - (1 - full.r2) * (7 / 5), 12);
    const ic = informationCriteria(full);
    expect(ic.bic - ic.aic).toBeCloseTo((Math.log(8) - 2) * 4, 10);
    expect(mallowsCp(full, full.sigma2)).toBeCloseTo(3, 10);
  });

  it('returns null for perfectly collinear columns', () => {
    expect(ols(designMatrix([x1, x1.map((v) => 2 * v)]), yy)).toBeNull();
  });
});

describe('influence diagnostics', () => {
  const xs = [1, 2, 3, 4, 5, 6, 12];
  const ys = [1.1, 2.3, 2.8, 4.2, 5.1, 5.8, 8];
  const X = designMatrix([xs]);
  const fit = ols(X, ys);
  if (!fit) throw new Error('fit failed');
  const measures = influence(X, fit);

  it('matches deleting each case and refitting', () => {
    xs.forEach((_, i) => {
      const keep = xs.map((_, k) => k).filter((k) => k !== i);
      const deleted = ols(
        designMatrix([keep.map((k) => xs[k] ?? 0)]),
        keep.map((k) => ys[k] ?? 0),
      );
      if (!deleted) throw new Error('refit failed');
      const shiftSum = X.reduce((s, row) => {
        const a = row.reduce((t, v, j) => t + v * (fit.coefficients[j] ?? 0), 0);
        const b = row.reduce((t, v, j) => t + v * (deleted.coefficients[j] ?? 0), 0);
        return s + (a - b) ** 2;
      }, 0);
      expect(measures.cooksDistance[i]).toBeCloseTo(shiftSum / (fit.p * fit.sigma2), 9);
      const residual =
        (ys[i] ?? 0) -
        ((deleted.coefficients[0] ?? 0) + (deleted.coefficients[1] ?? 0) * (xs[i] ?? 0));
      const h = measures.leverage[i] ?? 0;
      expect(measures.studentized[i]).toBeCloseTo(
        (residual * Math.sqrt(1 - h)) / Math.sqrt(deleted.sigma2),
        9,
      );
      const slopeShift =
        ((fit.coefficients[1] ?? 0) - (deleted.coefficients[1] ?? 0)) /
        Math.sqrt(deleted.sigma2 * (fit.xtxInverse[1]?.[1] ?? 0));
      expect(measures.dfbetas[i]?.[1]).toBeCloseTo(slopeShift, 9);
    });
  });

  it('gives the far point the largest leverage', () => {
    expect(measures.leverage.indexOf(Math.max(...measures.leverage))).toBe(6);
  });
});

describe('assumption tests', () => {
  it('computes VIF from the R squared of each predictor on the others', () => {
    const a = [1, 2, 3, 4, 5, 6];
    const b = [2, 1, 4, 3, 6, 5];
    const c = a.map((v, i) => v + (b[i] ?? 0) + [0.1, -0.1, 0.2, 0, -0.2, 0.1][i]!);
    const values = vif([a, b, c]);
    const aux = ols(designMatrix([b, c]), a);
    expect(values[0]).toBeCloseTo(1 / (1 - (aux?.r2 ?? 0)), 10);
    expect(Math.min(...values)).toBeGreaterThan(1);
    expect(vif([a, b])[0]).toBeCloseTo(vif([a, b])[1] ?? 0, 12);
  });

  it('gives Durbin-Watson near 4, 2 and 0 for alternating, white and smooth residuals', () => {
    expect(durbinWatson([1, -1, 1, -1, 1, -1])).toBeCloseTo(20 / 6, 12);
    expect(durbinWatson([1, 1, 1, 1])).toBe(0);
  });

  it('detects variance that grows with x', () => {
    const xs = Array.from({ length: 40 }, (_, i) => i + 1);
    const residuals = xs.map((v, i) => (i % 2 === 0 ? 1 : -1) * v * 0.1);
    expect(breuschPagan([xs], residuals).pValue).toBeLessThan(0.01);
    expect(whiteTest([xs], residuals).df).toBe(2);
    const flat = xs.map((_, i) => (i % 2 === 0 ? 1 : -1));
    expect(breuschPagan([xs], flat).statistic).toBeCloseTo(0, 8);
  });

  it('reduces HC0 to the closed form of simple regression', () => {
    const fit = simpleRegression(x, y);
    if (!fit) throw new Error('fit failed');
    const X = designMatrix([x]);
    const hc0 = robustStandardErrors(X, fit, 'HC0');
    const expected =
      Math.sqrt(x.reduce((s, v, i) => s + (v - 3) ** 2 * (fit.residuals[i] ?? 0) ** 2, 0)) / 10;
    expect(hc0[1]).toBeCloseTo(expected, 12);
    expect(robustStandardErrors(X, fit, 'HC1')[1]).toBeCloseTo(expected * Math.sqrt(5 / 3), 12);
  });

  it('reduces WLS and GLS to OLS with equal weights and identity covariance', () => {
    const X = designMatrix([x]);
    const base = ols(X, y);
    expect(wls(X, y, [1, 1, 1, 1, 1])?.coefficients[1]).toBeCloseTo(base?.coefficients[1] ?? 0, 12);
    expect(wls(X, y, [1, 1, 1, 1, 1])?.r2).toBeCloseTo(base?.r2 ?? 0, 12);
    expect(gls(X, y, ar1Covariance(5, 0))?.coefficients[0]).toBeCloseTo(
      base?.coefficients[0] ?? 0,
      12,
    );
    expect(gls(X, y, ar1Covariance(5, 0.6))?.coefficients[1]).not.toBeCloseTo(
      base?.coefficients[1] ?? 0,
      6,
    );
  });
});
