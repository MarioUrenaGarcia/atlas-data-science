import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  empiricalVariogram,
  fieldMoments,
  gaussianField,
  kernelWeights,
  rotateFields,
  squaredExponentialCorrelation,
  theoreticalVariogram,
} from '../../../src/lib/stochastic/randomField.ts';

describe('Gaussian random fields', () => {
  it('uses kernels with unit sum of squares', () => {
    const weights = kernelWeights(2.5);
    expect(weights.reduce((t, w) => t + w * w, 0)).toBeCloseTo(1, 12);
  });

  it('has mean 0 and variance 1', () => {
    const field = gaussianField(96, 3, new Random(1));
    const { mean, variance } = fieldMoments(field);
    expect(Math.abs(mean)).toBeLessThan(0.15);
    expect(Math.abs(variance - 1)).toBeLessThan(0.15);
  });

  it('has the squared exponential variogram', () => {
    const size = 128;
    const length = 4;
    const lags = Array.from({ length: 13 }, () => 0);
    const runs = 6;
    for (let run = 0; run < runs; run += 1) {
      const gamma = empiricalVariogram(
        gaussianField(size, length, new Random(100 + run)),
        size,
        12,
      );
      gamma.forEach((value, h) => (lags[h] = (lags[h] ?? 0) + value / runs));
    }
    for (const h of [2, 4, 8]) {
      expect(Math.abs((lags[h] ?? 0) - theoreticalVariogram(h, length))).toBeLessThan(0.08);
    }
    expect(squaredExponentialCorrelation(length, length)).toBeCloseTo(Math.exp(-0.5), 12);
  });

  it('adds a nugget jump at the origin', () => {
    expect(theoreticalVariogram(0, 3, 1, 0.3)).toBe(0);
    expect(theoreticalVariogram(1e-9, 3, 1, 0.3)).toBeCloseTo(0.3, 6);
    const field = gaussianField(96, 5, new Random(2), 0.3);
    expect(empiricalVariogram(field, 96, 1)[1] ?? 0).toBeGreaterThan(0.25);
  });

  it('rotations of independent fields keep unit variance', () => {
    const a = gaussianField(96, 3, new Random(3));
    const b = gaussianField(96, 3, new Random(4));
    const { variance } = fieldMoments(rotateFields(a, b, 0.7));
    expect(Math.abs(variance - 1)).toBeLessThan(0.2);
  });
});
