import { describe, expect, it } from 'vitest';
import {
  correlationMatrix,
  covarianceMatrix,
  hotellingOneSample,
  hotellingTwoSample,
  mahalanobisSquared,
  meanVector,
  pca,
  pcaSvd,
} from '../../../src/lib/multivariate/descriptive.ts';

const data = [
  [2, 4],
  [4, 6],
  [6, 11],
  [8, 9],
];

describe('mean vector and covariance', () => {
  it('matches hand computation', () => {
    expect(meanVector(data)).toEqual([5, 7.5]);
    const s = covarianceMatrix(data);
    // Deviations: x (-3, -1, 1, 3), y (-3.5, -1.5, 3.5, 1.5); cross products add up to 20.
    expect(s[0]?.[0]).toBeCloseTo(20 / 3, 12);
    expect(s[1]?.[1]).toBeCloseTo(29 / 3, 12);
    expect(s[0]?.[1]).toBeCloseTo(20 / 3, 12);
    expect(covarianceMatrix(data, false)[0]?.[0]).toBeCloseTo(5, 12);
    const r = correlationMatrix(data);
    expect(r[0]?.[1]).toBeCloseTo(20 / Math.sqrt(20 * 29), 12);
    expect(r[0]?.[0]).toBeCloseTo(1, 12);
  });
});

describe('Mahalanobis distance', () => {
  it('reduces to the Euclidean distance with the identity and scales by the variance', () => {
    expect(
      mahalanobisSquared(
        [3, 4],
        [0, 0],
        [
          [1, 0],
          [0, 1],
        ],
      ),
    ).toBeCloseTo(25, 12);
    expect(
      mahalanobisSquared(
        [2, 0],
        [0, 0],
        [
          [4, 0],
          [0, 1],
        ],
      ),
    ).toBeCloseTo(1, 12);
    expect(
      Number.isNaN(
        mahalanobisSquared(
          [1, 1],
          [0, 0],
          [
            [1, 1],
            [1, 1],
          ],
        ),
      ),
    ).toBe(true);
  });
});

describe('Hotelling T²', () => {
  it('one-sample statistic and F conversion', () => {
    const r = hotellingOneSample(data, [5, 7.5]);
    expect(r.t2).toBeCloseTo(0, 12);
    expect(r.pValue).toBeCloseTo(1, 9);
    const s = hotellingOneSample(data, [4, 6]);
    expect(s.df1).toBe(2);
    expect(s.df2).toBe(2);
    expect(s.f).toBeCloseTo((2 / (2 * 3)) * s.t2, 12);
    expect(s.pValue).toBeGreaterThan(0);
    expect(s.pValue).toBeLessThan(1);
  });
  it('one variable reduces to the square of the t statistic', () => {
    const x = [[1], [2], [4], [5]];
    const t = (3 - 1) / Math.sqrt(10 / 3 / 4);
    expect(hotellingOneSample(x, [1]).t2).toBeCloseTo(t * t, 10);
  });
  it('two-sample test detects shifted means', () => {
    const b = data.map(([x, y]) => [(x ?? 0) + 10, (y ?? 0) + 10]);
    const r = hotellingTwoSample(data, b);
    expect(r.df2).toBe(5);
    expect(r.pValue).toBeLessThan(0.05);
  });
});

describe('principal components', () => {
  it('eigen and SVD routes agree and the variances add up to the total', () => {
    const r = pca(data);
    const s = pcaSvd(data);
    const total = 20 / 3 + 29 / 3;
    expect((r.variances[0] ?? 0) + (r.variances[1] ?? 0)).toBeCloseTo(total, 10);
    expect(r.variances[0]).toBeCloseTo(s.variances[0] ?? 0, 9);
    expect(r.cumulative[1]).toBeCloseTo(1, 12);
    expect(Math.abs(r.vectors[0]?.[0] ?? 0)).toBeCloseTo(Math.abs(s.vectors[0]?.[0] ?? 0), 9);
    r.scores.forEach((row, i) => expect(row[0]).toBeCloseTo(s.scores[i]?.[0] ?? 0, 8));
    const mean = r.scores.reduce((sum, row) => sum + (row[0] ?? 0), 0) / r.scores.length;
    expect(mean).toBeCloseTo(0, 12);
  });
  it('standardized PCA uses the correlation matrix and its loadings are correlations', () => {
    const r = pca(data, true);
    expect((r.variances[0] ?? 0) + (r.variances[1] ?? 0)).toBeCloseTo(2, 10);
    const rho = 20 / Math.sqrt(20 * 29);
    expect(r.variances[0]).toBeCloseTo(1 + rho, 10);
    expect(r.loadings[0]?.[0]).toBeCloseTo(Math.sqrt((1 + rho) / 2), 10);
  });
});
