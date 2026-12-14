import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  archLmTest,
  filterStochasticVolatility,
  garchVarianceForecast,
  normalExpectedShortfall,
  normalVar,
  simulateGarch,
  simulateStochasticVolatility,
  studentTExpectedShortfall,
  studentTVar,
} from '../../../src/lib/timeseries/index.ts';

describe('volatility models', () => {
  it('rejects constant variance for GARCH returns and not for normal noise', () => {
    const garch = simulateGarch({ omega: 0.05, alpha: [0.15], beta: [0.8] }, 2000, new Random(3));
    expect(archLmTest(garch.returns, 5).pValue).toBeLessThan(0.001);
    const random = new Random(4);
    const noise = Array.from({ length: 2000 }, () => random.normal());
    expect(archLmTest(noise, 5).pValue).toBeGreaterThan(0.01);
  });

  it('forecasts the GARCH variance of the example', () => {
    const f = garchVarianceForecast(2.09, 0.02, 0.08, 0.9, 30);
    expect(f[0]).toBeCloseTo(2.09, 10);
    expect(f[29]).toBeCloseTo(1 + 0.98 ** 29 * 1.09, 10);
    expect(f[29]).toBeCloseTo(1.607, 3);
  });

  it('filters a stochastic volatility path close to the true one', () => {
    const spec = { mu: 0, phi: 0.95, sigmaEta: 0.3 };
    const path = simulateStochasticVolatility(spec, 600, new Random(9));
    const f = filterStochasticVolatility(path.returns, spec, 400, new Random(10));
    const truth = path.variance.map((v) => Math.sqrt(v));
    const mt = truth.reduce((a, b) => a + b, 0) / truth.length;
    const mf = f.mean.reduce((a, b) => a + b, 0) / f.mean.length;
    let num = 0;
    let dt = 0;
    let df = 0;
    truth.forEach((v, t) => {
      num += (v - mt) * ((f.mean[t] ?? 0) - mf);
      dt += (v - mt) ** 2;
      df += ((f.mean[t] ?? 0) - mf) ** 2;
    });
    expect(num / Math.sqrt(dt * df)).toBeGreaterThan(0.6);
    expect(f.lower.every((l, t) => l <= (f.upper[t] ?? 0))).toBe(true);
  });

  it('gives Student t risk measures above the normal ones at the same variance in the far tail', () => {
    expect(normalVar(0, 1.5, 0.99)).toBeCloseTo(3.49, 2);
    expect(normalExpectedShortfall(0, 1.5, 0.975)).toBeCloseTo(3.51, 2);
    expect(studentTExpectedShortfall(1.5, 3, 0.99)).toBeGreaterThan(
      normalExpectedShortfall(0, 1.5, 0.99),
    );
    expect(studentTVar(1.5, 3, 0.995)).toBeGreaterThan(normalVar(0, 1.5, 0.995));
  });
});
