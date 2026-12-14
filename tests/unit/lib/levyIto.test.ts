import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { mean, variance } from '../../../src/lib/stats/index.ts';
import { brownianPath } from '../../../src/lib/stochastic/brownian.ts';
import { itoComparison, itoFunction } from '../../../src/lib/stochastic/ito.ts';
import {
  jumpDiffusionMoments,
  jumpDiffusionPath,
  largestIncrement,
  stableLevyPath,
} from '../../../src/lib/stochastic/levy.ts';

describe('Lévy processes', () => {
  it('jump diffusion has the compound Poisson moments', () => {
    const p = { mu: 0.1, sigma: 0.5, lambda: 2, jumpMean: -0.3, jumpSd: 0.4 };
    const random = new Random(6);
    const ends = Array.from(
      { length: 8000 },
      () => jumpDiffusionPath(p, 50, 1.5, random).values[50] ?? 0,
    );
    const moments = jumpDiffusionMoments(p, 1.5);
    expect(mean(ends)).toBeCloseTo(moments.mean, 1);
    expect(variance(ends) / moments.variance).toBeCloseTo(1, 1);
  });

  it('stable motion with alpha = 2 is Brownian motion with variance 2t', () => {
    const random = new Random(4);
    const ends = Array.from({ length: 6000 }, () => stableLevyPath(2, 1, 20, 1, random)[20] ?? 0);
    expect(variance(ends)).toBeCloseTo(2, 0);
    expect(Math.abs(variance(ends) - 2)).toBeLessThan(0.15);
  });

  it('measures the largest increment', () => {
    expect(largestIncrement([0, 1, 0.5, 3])).toBe(2.5);
  });
});

describe("Itô's formula", () => {
  it('W^2 minus 2 int W dW is close to t and the Itô correction is exactly t', () => {
    const random = new Random(1);
    const path = brownianPath(400, 1, random);
    const result = itoComparison(
      path,
      1 / 400,
      itoFunction('cuadrado', { s0: 1, mu: 0, sigma: 1 }),
    );
    // Exact minus ordinary is the sum of squared increments, close to t = 1.
    const gap = (result.exact[400] ?? 0) - (result.ordinary[400] ?? 0);
    expect(gap).toBeCloseTo(1, 0);
    expect(result.correction[400]).toBeCloseTo(1, 10);
  });

  it('Itô closes the gap as dt shrinks, the ordinary chain rule does not', () => {
    const random = new Random(2);
    const path = brownianPath(2 ** 14, 1, random);
    const fn = itoFunction('geometrico', { s0: 1, mu: 0.1, sigma: 0.8 });
    const result = itoComparison(path, 1 / 2 ** 14, fn);
    const end = 2 ** 14;
    const exact = result.exact[end] ?? 0;
    expect(Math.abs((result.ito[end] ?? 0) - exact) / exact).toBeLessThan(0.02);
    expect(Math.abs((result.ordinary[end] ?? 0) - exact)).toBeGreaterThan(
      5 * Math.abs((result.ito[end] ?? 0) - exact),
    );
  });

  it('derivatives are consistent', () => {
    const fn = itoFunction('seno', { s0: 1, mu: 0, sigma: 1 });
    const h = 1e-4;
    expect((fn.f(0, 0.3 + h) - fn.f(0, 0.3 - h)) / (2 * h)).toBeCloseTo(fn.fx(0, 0.3), 6);
    const g = itoFunction('geometrico', { s0: 2, mu: 0.2, sigma: 0.5 });
    expect((g.f(1 + h, 0.1) - g.f(1 - h, 0.1)) / (2 * h)).toBeCloseTo(g.ft(1, 0.1), 6);
    expect((g.fx(1, 0.1 + h) - g.fx(1, 0.1 - h)) / (2 * h)).toBeCloseTo(g.fxx(1, 0.1), 6);
  });
});
