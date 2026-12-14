import { describe, expect, it } from 'vitest';
import { ar1Covariance, estimatorCovariances } from '../../../src/lib/regression/diagnostics.ts';
import { designMatrix } from '../../../src/lib/regression/linear.ts';

const xs = Array.from({ length: 12 }, (_, i) => i + 1);
const x = designMatrix([xs]);

describe('estimatorCovariances', () => {
  it('matches sigma^2 (X^T X)^(-1) for both estimators when the errors are independent with equal variance', () => {
    const identity = xs.map((_, i) => xs.map((__, j) => (i === j ? 4 : 0)));
    const result = estimatorCovariances(x, identity)!;
    const sxx = xs.reduce((s, v) => s + (v - 6.5) ** 2, 0);
    expect(result.ols[1]![1]!).toBeCloseTo(4 / sxx, 10);
    expect(result.gls[1]![1]!).toBeCloseTo(4 / sxx, 10);
    expect(result.olsReported[1]![1]!).toBeCloseTo(4 / sxx, 10);
  });

  it('gives generalized least squares the smaller slope variance under heteroscedasticity', () => {
    const diagonal = xs.map((v, i) => xs.map((_, j) => (i === j ? v * v : 0)));
    const result = estimatorCovariances(x, diagonal)!;
    expect(result.gls[1]![1]!).toBeLessThan(result.ols[1]![1]!);
  });

  it('shows the slope variance reported by least squares below the true one with positive AR(1) errors', () => {
    const result = estimatorCovariances(x, ar1Covariance(12, 0.7))!;
    expect(result.olsReported[1]![1]!).toBeLessThan(result.ols[1]![1]!);
    expect(result.gls[1]![1]!).toBeLessThanOrEqual(result.ols[1]![1]! + 1e-12);
  });
});
