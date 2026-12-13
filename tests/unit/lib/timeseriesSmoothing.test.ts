import { describe, expect, it } from 'vitest';
import {
  exponentialWeights,
  hodrickPrescott,
  holt,
  holtWinters,
  savitzkyGolay,
  savitzkyGolayCoefficients,
  simpleExponentialSmoothing,
  weightedMovingAverage,
} from '../../../src/lib/timeseries/index.ts';

describe('moving averages and exponential smoothing', () => {
  it('weights the most recent value last', () => {
    const out = weightedMovingAverage([10, 20, 30], [1, 2, 3]);
    expect(out[2]).toBeCloseTo((10 + 40 + 90) / 6, 12);
    expect(out[1]).toBeNaN();
  });

  it('simple exponential smoothing with alpha 1 forecasts the last value', () => {
    const r = simpleExponentialSmoothing([5, 7, 4], 1);
    expect(r.fitted).toEqual([5, 5, 7]);
  });

  it('matches a hand computation with alpha 0.5', () => {
    const r = simpleExponentialSmoothing([10, 14, 12], 0.5, 10);
    expect(r.level).toEqual([10, 12, 12]);
    expect(r.fitted).toEqual([10, 10, 12]);
    expect(r.sse).toBeCloseTo(0 + 16 + 0, 12);
  });

  it('exponential weights decay geometrically and sum to one in the limit', () => {
    const w = exponentialWeights(0.3, 200);
    expect(w[0]).toBeCloseTo(0.3, 12);
    expect(w[2]).toBeCloseTo(0.3 * 0.49, 12);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
});

describe('Holt and Holt-Winters', () => {
  it('Holt with alpha and beta equal to 1 extrapolates a straight line exactly', () => {
    const y = [3, 5, 7, 9, 11];
    const r = holt(y, 1, 1, 3);
    expect(r.forecast).toEqual([13, 15, 17]);
  });

  it('damped trend forecasts approach l + phi b / (1 - phi)', () => {
    const r = holt([0, 1, 2, 3, 4], 1, 1, 400, 0.8);
    const l = r.level[4] ?? 0;
    const b = r.trend[4] ?? 0;
    expect(r.forecast[399]).toBeCloseTo(l + (0.8 * b) / 0.2, 6);
  });

  it('additive Holt-Winters reproduces a constant seasonal pattern', () => {
    const pattern = [4, -1, -3, 0];
    const y = Array.from({ length: 20 }, (_, t) => 50 + (pattern[t % 4] ?? 0));
    const r = holtWinters(y, 4, 0.3, 0.1, 0.2, 'aditiva', 4);
    r.forecast.forEach((v, h) => expect(v).toBeCloseTo(50 + (pattern[(20 + h) % 4] ?? 0), 8));
    expect(r.sse).toBeCloseTo(0, 8);
  });

  it('multiplicative Holt-Winters reproduces constant seasonal factors', () => {
    const factors = [1.25, 0.75, 1.1, 0.9];
    const y = Array.from({ length: 16 }, (_, t) => 200 * (factors[t % 4] ?? 1));
    const r = holtWinters(y, 4, 0.4, 0.1, 0.3, 'multiplicativa', 4);
    r.forecast.forEach((v, h) => expect(v).toBeCloseTo(200 * (factors[(16 + h) % 4] ?? 1), 8));
  });
});

describe('filters', () => {
  it('Hodrick-Prescott returns the data with lambda 0 and a straight line for a huge lambda', () => {
    const y = [1, 4, 2, 6, 3, 8, 5];
    hodrickPrescott(y, 0).forEach((v, i) => expect(v).toBeCloseTo(y[i] ?? 0, 8));
    const smooth = hodrickPrescott(y, 1e9);
    const d2 = smooth.slice(2).map((v, i) => v - 2 * (smooth[i + 1] ?? 0) + (smooth[i] ?? 0));
    for (const v of d2) expect(Math.abs(v)).toBeLessThan(1e-4);
  });

  it('Savitzky-Golay quadratic weights over five points are (-3, 12, 17, 12, -3)/35', () => {
    const c = savitzkyGolayCoefficients(2, 2);
    [-3, 12, 17, 12, -3].forEach((v, i) => expect(c[i]).toBeCloseTo(v / 35, 10));
    const y = Array.from({ length: 9 }, (_, t) => 1 + 2 * t - 0.5 * t * t);
    const f = savitzkyGolay(y, 2, 2);
    for (let t = 2; t < 7; t += 1) expect(f[t]).toBeCloseTo(y[t] ?? 0, 10);
  });
});
