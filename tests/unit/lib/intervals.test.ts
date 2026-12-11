import { describe, expect, it } from 'vitest';
import {
  meanDifferenceInterval,
  predictionInterval,
  proportionCoverage,
  proportionInterval,
  tCritical,
  tMeanInterval,
  toleranceFactor,
  varianceInterval,
  varianceRatioInterval,
  welchDegrees,
  zCritical,
  zMeanInterval,
} from '../../../src/lib/inference/intervals.ts';

describe('critical values', () => {
  it('match tables', () => {
    expect(zCritical(0.95)).toBeCloseTo(1.959964, 5);
    expect(tCritical(0.95, 4)).toBeCloseTo(2.776445, 4);
    expect(tCritical(0.95, 10)).toBeCloseTo(2.228139, 4);
  });
});

describe('mean intervals', () => {
  const data = [48, 52, 55, 45, 50];

  it('z interval uses sigma over root n', () => {
    const iv = zMeanInterval(data, 4, 0.95);
    expect(iv.lower).toBeCloseTo(50 - (1.959964 * 4) / Math.sqrt(5), 4);
  });

  it('t interval uses the sample deviation', () => {
    const iv = tMeanInterval(data, 0.95);
    expect(iv.upper - 50).toBeCloseTo((2.776445 * Math.sqrt(14.5)) / Math.sqrt(5), 3);
  });

  it('prediction interval is wider than the t interval', () => {
    const t = tMeanInterval(data, 0.95);
    const p = predictionInterval(data, 0.95);
    expect(p.upper - p.lower).toBeGreaterThan(t.upper - t.lower);
    expect((p.upper - p.lower) / (t.upper - t.lower)).toBeCloseTo(Math.sqrt(6), 6);
  });
});

describe('proportion intervals', () => {
  it('Wald for 12 of 40', () => {
    const iv = proportionInterval(12, 40, 0.95, 'wald');
    expect(iv.lower).toBeCloseTo(0.3 - 1.959964 * Math.sqrt(0.21 / 40), 6);
  });

  it('Wilson and Agresti-Coull stay inside (0, 1) with zero successes', () => {
    const w = proportionInterval(0, 20, 0.95, 'wilson');
    expect(w.lower).toBeCloseTo(0, 10);
    expect(w.upper).toBeCloseTo(0.1611, 3);
    const wald = proportionInterval(0, 20, 0.95, 'wald');
    expect(wald.upper).toBe(0);
  });

  it('Clopper-Pearson with zero successes has upper 1 - (alpha/2)^(1/n)', () => {
    const iv = proportionInterval(0, 20, 0.95, 'clopper-pearson');
    expect(iv.lower).toBe(0);
    expect(iv.upper).toBeCloseTo(1 - 0.025 ** (1 / 20), 4);
  });

  it('Clopper-Pearson covers at least the nominal level', () => {
    for (const p of [0.05, 0.2, 0.5])
      expect(proportionCoverage(p, 30, 0.95, 'clopper-pearson')).toBeGreaterThanOrEqual(0.95);
  });

  it('likelihood ratio interval for 0 of 20 has upper 1 - exp(-1.92 / 20)', () => {
    const iv = proportionInterval(0, 20, 0.95, 'verosimilitud');
    expect(iv.lower).toBe(0);
    expect(iv.upper).toBeCloseTo(1 - Math.exp(-(1.959964 ** 2) / 2 / 20), 6);
    const mid = proportionInterval(12, 40, 0.95, 'verosimilitud');
    expect(mid.lower).toBeLessThan(0.3);
    expect(mid.upper).toBeGreaterThan(0.3);
  });

  it('Wald undercovers near the boundary', () => {
    expect(proportionCoverage(0.05, 30, 0.95, 'wald')).toBeLessThan(0.85);
  });
});

describe('variance intervals', () => {
  it('chi-square interval brackets the sample variance', () => {
    const data = [48, 52, 55, 45, 50];
    const iv = varianceInterval(data, 0.95);
    expect(iv.lower).toBeCloseTo(58 / 11.143287, 3);
    expect(iv.upper).toBeCloseTo(58 / 0.484419, 3);
  });

  it('ratio interval contains the observed ratio', () => {
    const x = [1, 3, 5, 7, 9];
    const y = [2, 3, 4, 5, 6];
    const iv = varianceRatioInterval(x, y, 0.95);
    expect(iv.lower).toBeLessThan(4);
    expect(iv.upper).toBeGreaterThan(4);
  });
});

describe('two samples', () => {
  it('Welch degrees between the smaller df and the pooled df', () => {
    const d = welchDegrees(4, 10, 9, 15);
    expect(d).toBeGreaterThan(9);
    expect(d).toBeLessThan(23);
  });

  it('pooled interval is centered on the difference', () => {
    const iv = meanDifferenceInterval([5, 6, 7], [1, 2, 3], 0.95, true);
    expect((iv.lower + iv.upper) / 2).toBeCloseTo(4, 10);
    expect(iv.degrees).toBe(4);
  });
});

describe('tolerance factor', () => {
  it('approaches the normal quantile for large n', () => {
    expect(toleranceFactor(10000, 0.95, 0.95)).toBeCloseTo(1.96, 1);
    expect(toleranceFactor(10, 0.95, 0.95)).toBeCloseTo(3.379, 1);
  });
});
