import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  acf,
  arfimaAcf,
  fractionalDifferenceWeights,
  hurstExponent,
  rescaledRange,
  simulateArfima,
  stepwiseSearch,
} from '../../../src/lib/timeseries/index.ts';

describe('long memory', () => {
  it('gives rho(1) = d / (1 - d) and a slow hyperbolic decay', () => {
    const rho = arfimaAcf(0.3, 100);
    expect(rho[1]).toBeCloseTo(0.3 / 0.7, 12);
    // rho(h) ~ C h^(2d - 1): the ratio between lags 100 and 10 approaches 10^(-0.4).
    expect((rho[100] ?? 0) / (rho[10] ?? 1)).toBeCloseTo(10 ** -0.4, 1);
  });

  it('computes the fractional difference weights of the example', () => {
    const w = fractionalDifferenceWeights(0.3, 4);
    expect(w[1]).toBeCloseTo(-0.3, 12);
    expect(w[2]).toBeCloseTo(-0.105, 12);
    expect(w[3]).toBeCloseTo(-0.0595, 12);
  });

  it('reduces to the identity and to the first difference for d = 0 and d = 1', () => {
    expect(fractionalDifferenceWeights(0, 3)).toEqual([1, 0, 0]);
    const first = fractionalDifferenceWeights(1, 3);
    expect(first[0]).toBe(1);
    expect(first[1]).toBe(-1);
    expect(Math.abs(first[2] ?? 1)).toBe(0);
  });

  it('simulates series with the theoretical first autocorrelation', () => {
    const y = simulateArfima(0.3, 4000, new Random(5), 600);
    expect(acf(y, 1)[1]).toBeCloseTo(0.3 / 0.7, 1);
  });

  it('computes the rescaled range of a small window', () => {
    // Deviations from the mean 2.5: -1.5, -0.5, 0.5, 1.5; cumulative -1.5, -2, -1.5, 0.
    const rs = rescaledRange([1, 2, 3, 4]);
    expect(rs).toBeCloseTo(2 / Math.sqrt(1.25), 12);
  });

  it('estimates a larger Hurst exponent for long memory than for white noise', () => {
    const sizes = [16, 32, 64, 128, 256];
    const random = new Random(3);
    const noise = Array.from({ length: 4096 }, () => random.normal(0, 1));
    const memory = simulateArfima(0.35, 4096, new Random(8), 800);
    expect(hurstExponent(memory, sizes).hurst).toBeGreaterThan(
      hurstExponent(noise, sizes).hurst + 0.15,
    );
  });

  it('follows the stepwise search to a local minimum', () => {
    const grid = [
      [10, 9, 8],
      [7, 6, 5],
      [8, 4, 6],
    ];
    const result = stepwiseSearch(grid);
    expect(result.best).toEqual({ p: 2, q: 1 });
    expect(result.steps[0]).toEqual({ p: 0, q: 0, accepted: true });
  });
});
