import { describe, expect, it } from 'vitest';
import {
  impliedCorrelation,
  principalAxisFactoring,
  promax,
  varimax,
  varimaxCriterion,
} from '../../../src/lib/multivariate/factor.ts';
import { multiply, transpose, type Matrix } from '../../../src/lib/linalg/index.ts';

/** Correlation matrix generated exactly by a known two-factor model. */
function modelCorrelation(lambda: Matrix): Matrix {
  const llt = multiply(lambda, transpose(lambda));
  return llt.map((row, j) => row.map((value, l) => (j === l ? 1 : value)));
}

const lambda = [
  [0.8, 0],
  [0.7, 0],
  [0.6, 0],
  [0, 0.8],
  [0, 0.7],
  [0, 0.6],
];

describe('principal axis factoring', () => {
  it('recovers the communalities of an exact two-factor model', () => {
    const r = modelCorrelation(lambda);
    const model = principalAxisFactoring(r, 2);
    const expected = lambda.map((row) => row.reduce((s, v) => s + v * v, 0));
    model.communalities.forEach((h, j) => expect(h).toBeCloseTo(expected[j] ?? 0, 5));
    const implied = impliedCorrelation(model);
    implied.forEach((row, j) =>
      row.forEach((value, l) => expect(value).toBeCloseTo(r[j]?.[l] ?? 0, 5)),
    );
  });
});

describe('rotations', () => {
  it('varimax recovers simple structure and keeps communalities', () => {
    const angle = 0.5;
    const t = [
      [Math.cos(angle), -Math.sin(angle)],
      [Math.sin(angle), Math.cos(angle)],
    ];
    const mixed = multiply(lambda, t);
    const rotated = varimax(mixed);
    expect(varimaxCriterion(rotated.loadings)).toBeGreaterThan(varimaxCriterion(mixed));
    rotated.loadings.forEach((row, j) => {
      const h = row.reduce((s, v) => s + v * v, 0);
      expect(h).toBeCloseTo((lambda[j]?.[0] ?? 0) ** 2 + (lambda[j]?.[1] ?? 0) ** 2, 10);
      // Each variable loads on one factor only, up to sign and order.
      expect(Math.min(Math.abs(row[0] ?? 0), Math.abs(row[1] ?? 0))).toBeLessThan(1e-6);
    });
  });
  it('promax returns unit diagonal factor correlations and detects correlated factors', () => {
    // Oblique structure: two factors with correlation 0.5.
    const phi = [
      [1, 0.5],
      [0.5, 1],
    ];
    const common = multiply(multiply(lambda, phi), transpose(lambda));
    const r = common.map((row, j) => row.map((value, l) => (j === l ? 1 : value)));
    const model = principalAxisFactoring(r, 2);
    const result = promax(model.loadings);
    expect(result.factorCorrelation[0]?.[0]).toBeCloseTo(1, 6);
    expect(Math.abs(result.factorCorrelation[0]?.[1] ?? 0)).toBeGreaterThan(0.3);
  });
});
