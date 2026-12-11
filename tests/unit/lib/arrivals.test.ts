import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  countUpTo,
  interArrivalTimes,
  poissonArrivalTimes,
} from '../../../src/lib/stochastic/arrivals.ts';

describe('poisson arrivals', () => {
  it('is reproducible for a seed and increasing', () => {
    const a = poissonArrivalTimes(new Random(11), 0.5, 50);
    const b = poissonArrivalTimes(new Random(11), 0.5, 50);
    expect(a).toEqual(b);
    for (let k = 1; k < a.length; k += 1) expect(a[k]).toBeGreaterThan(a[k - 1] ?? 0);
  });

  it('has exponential gaps with mean and variance 1/rate and 1/rate^2', () => {
    const rate = 0.5;
    const gaps = interArrivalTimes(poissonArrivalTimes(new Random(3), rate, 40000));
    const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    const variance = gaps.reduce((s, g) => s + (g - mean) ** 2, 0) / (gaps.length - 1);
    expect(mean).toBeCloseTo(2, 1);
    expect(variance).toBeGreaterThan(3.8);
    expect(variance).toBeLessThan(4.2);
    // P(T > 1/rate) = e^{-1} = 0.3679.
    const beyondMean = gaps.filter((g) => g > 1 / rate).length / gaps.length;
    expect(beyondMean).toBeCloseTo(Math.exp(-1), 2);
  });

  it('counts arrivals up to a time', () => {
    const times = [0.5, 1.2, 1.2, 3];
    expect(countUpTo(times, 0)).toBe(0);
    expect(countUpTo(times, 0.5)).toBe(1);
    expect(countUpTo(times, 1.2)).toBe(3);
    expect(countUpTo(times, 10)).toBe(4);
    expect(interArrivalTimes([1, 3, 6])).toEqual([1, 2, 3]);
  });
});
