import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { regressionWithArErrors, transferWeights } from '../../../src/lib/timeseries/index.ts';

describe('dynamic regression', () => {
  it('recovers the slope and the error autocorrelation, with a wider standard error than OLS', () => {
    const random = new Random(12);
    const n = 400;
    const x = Array.from({ length: n }, (_, t) => 25 + 5 * Math.sin(t / 15) + random.normal(0, 2));
    let eta = 0;
    const y = x.map((v) => {
      eta = 0.7 * eta + random.normal(0, 3);
      return 50 + 2 * v + eta;
    });
    const fit = regressionWithArErrors(y, x);
    expect(fit).not.toBeNull();
    expect(fit?.rho ?? 0).toBeCloseTo(0.7, 1);
    expect(fit?.arError.slope ?? 0).toBeCloseTo(2, 0);
    expect(fit?.arError.slopeSe ?? 0).toBeGreaterThan(fit?.ols.slopeSe ?? Infinity);
  });

  it('gives the transfer weights of the example', () => {
    expect(transferWeights(4, 0.5, 1, 5)).toEqual([0, 4, 2, 1, 0.5]);
    const total = transferWeights(4, 0.5, 1, 200).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(8, 10);
  });
});
