import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { jarqueBera } from '../../../src/lib/regression/diagnostics.ts';

describe('Jarque-Bera test', () => {
  it('matches the hand computation on a symmetric sample', () => {
    // Deviations -2..2: m2 = 2, m3 = 0, m4 = 6.8, so K = 6.8 / 4 - 3 = -1.3 and JB = 5 (1.69 / 4) / 6.
    const result = jarqueBera([1, 2, 3, 4, 5]);
    expect(result.skewness).toBeCloseTo(0, 12);
    expect(result.excessKurtosis).toBeCloseTo(-1.3, 12);
    expect(result.statistic).toBeCloseTo(0.352083, 6);
    expect(result.pValue).toBeCloseTo(Math.exp(-0.352083 / 2), 6);
  });

  it('does not reject a large normal sample and rejects a skewed one', () => {
    const random = new Random(11);
    const normal = Array.from({ length: 2000 }, () => random.normal(0, 1));
    const skewed = Array.from({ length: 2000 }, () => random.exponential(1));
    expect(jarqueBera(normal).pValue).toBeGreaterThan(0.01);
    const result = jarqueBera(skewed);
    expect(result.skewness).toBeGreaterThan(1.5);
    expect(result.pValue).toBeLessThan(1e-6);
  });
});
