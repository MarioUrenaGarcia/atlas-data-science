import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  etsLogLikelihood,
  etsName,
  etsVarianceFactors,
  fitEts,
  holt,
  simulateEtsPaths,
} from '../../../src/lib/timeseries/index.ts';

describe('ETS models', () => {
  it('names models with the usual notation', () => {
    expect(etsName({ error: 'M', trend: 'Ad', season: 'N' })).toBe('ETS(M,Ad,N)');
  });

  it('gives the simple exponential smoothing variance sigma^2 (1 + (h - 1) alpha^2)', () => {
    const f = etsVarianceFactors(
      { alpha: 0.3, beta: 0, gamma: 0, phi: 1 },
      { error: 'A', trend: 'N', season: 'N' },
      12,
      5,
    );
    f.forEach((v, i) => expect(v).toBeCloseTo(1 + i * 0.09, 12));
  });

  it('gives the Holt multipliers alpha (1 + j beta)', () => {
    const f = etsVarianceFactors(
      { alpha: 0.5, beta: 0.2, gamma: 0, phi: 1 },
      { error: 'A', trend: 'A', season: 'N' },
      12,
      3,
    );
    expect(f[1]).toBeCloseTo(1 + (0.5 * 1.2) ** 2, 12);
    expect(f[2]).toBeCloseTo(1 + (0.5 * 1.2) ** 2 + (0.5 * 1.4) ** 2, 12);
  });

  it('computes the Gaussian log-likelihood of additive and relative errors', () => {
    const y = [10, 12, 11];
    const f = [11, 11, 11];
    const a = etsLogLikelihood(y, f, 'A');
    expect(a.sigma).toBeCloseTo(Math.sqrt(2 / 3), 12);
    expect(a.logLikelihood).toBeCloseTo(-1.5 * (Math.log(2 * Math.PI * (2 / 3)) + 1), 12);
    const m = etsLogLikelihood(y, f, 'M');
    expect(m.logLikelihood).toBeCloseTo(
      -1.5 * (Math.log(2 * Math.PI * (2 / 3 / 121)) + 1) - 3 * Math.log(11),
      10,
    );
  });

  it('prefers a trend model for a series with a clear trend', () => {
    const random = new Random(4);
    const y = Array.from({ length: 80 }, (_, t) => 50 + 2 * t + random.normal(0, 2));
    const level = fitEts(y, { error: 'A', trend: 'N', season: 'N' }, 12, 4);
    const trend = fitEts(y, { error: 'A', trend: 'A', season: 'N' }, 12, 4);
    expect(trend.aicc).toBeLessThan(level.aicc);
    expect((trend.forecast[3] ?? 0) - (y[79] ?? 0)).toBeGreaterThan(4);
  });

  it('simulates paths centered on the point forecast', () => {
    const random = new Random(9);
    const y = Array.from({ length: 60 }, () => 20 + random.normal(0, 1));
    const fit = fitEts(y, { error: 'A', trend: 'N', season: 'N' }, 12, 3);
    const paths = simulateEtsPaths(y, fit, 12, 3, 400, new Random(2));
    const mean = paths.reduce((a, p) => a + (p[0] ?? 0), 0) / paths.length;
    expect(Math.abs(mean - (fit.forecast[0] ?? 0))).toBeLessThan(0.2);
  });

  it('runs Holt from given initial states', () => {
    const r = holt([100, 108, 115], 0.5, 0.4, 3, 1, { level: 92, trend: 8 });
    expect(r.level.map((v) => Number(v.toFixed(2)))).toEqual([100, 108, 115.5]);
    expect(r.trend[2]).toBeCloseTo(7.8, 10);
    expect(r.forecast[0]).toBeCloseTo(123.3, 10);
    expect(r.forecast[2]).toBeCloseTo(138.9, 10);
  });
});
