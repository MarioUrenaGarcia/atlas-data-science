import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  acf,
  adfTest,
  autocovariance,
  boxPierce,
  centeredMovingAverage,
  classicalDecomposition,
  dickeyFullerCriticalValues,
  difference,
  kpssTest,
  lag,
  ljungBox,
  pacf,
  pacfFromAcf,
  phillipsPerronTest,
  randomWalk,
  seasonalDifference,
  seasonalSubseries,
  stl,
  undifference,
  whiteNoise,
} from '../../../src/lib/timeseries/index.ts';

describe('lags and differences', () => {
  it('shifts and differences small series', () => {
    expect(lag([1, 2, 3], 1)).toEqual([NaN, 1, 2]);
    expect(difference([1, 4, 9, 16])).toEqual([3, 5, 7]);
    expect(difference([1, 4, 9, 16], 2)).toEqual([2, 2]);
    expect(seasonalDifference([1, 2, 3, 4, 6, 8], 3)).toEqual([3, 4, 5]);
    expect(undifference([3, 5, 7], 1)).toEqual([1, 4, 9, 16]);
  });

  it('groups observations by season', () => {
    expect(seasonalSubseries([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([
      [1, 4, 7],
      [2, 5],
      [3, 6],
    ]);
  });
});

describe('autocorrelation', () => {
  it('matches hand computations with the 1/n convention', () => {
    const x = [1, 2, 3, 4, 5];
    expect(autocovariance(x, 0)).toBeCloseTo(2, 12);
    expect(autocovariance(x, 1)).toBeCloseTo(0.8, 12);
    const r = acf(x, 2);
    expect(r[0]).toBe(1);
    expect(r[1]).toBeCloseTo(0.4, 12);
    expect(r[2]).toBeCloseTo(-0.1, 12);
  });

  it('gives the AR(1) partial autocorrelations from its theoretical ACF', () => {
    const phi = 0.6;
    const rho = Array.from({ length: 6 }, (_, k) => phi ** k);
    const p = pacfFromAcf(rho, 5);
    expect(p[0]).toBeCloseTo(0.6, 12);
    for (const v of p.slice(1)) expect(v).toBeCloseTo(0, 12);
  });

  it('recovers phi_22 of an AR(2) from its theoretical ACF', () => {
    const [a, b] = [0.5, 0.3];
    const rho = [1, a / (1 - b)];
    for (let k = 2; k <= 5; k += 1) rho.push(a * (rho[k - 1] ?? 0) + b * (rho[k - 2] ?? 0));
    const p = pacfFromAcf(rho, 4);
    expect(p[1]).toBeCloseTo(0.3, 12);
    expect(p[2]).toBeCloseTo(0, 12);
  });

  it('keeps sample autocorrelations of white noise inside the band', () => {
    const x = whiteNoise(2000, 1, new Random(3));
    const r = acf(x, 10).slice(1);
    for (const v of r) expect(Math.abs(v)).toBeLessThan(0.07);
    const p = pacf(x, 10);
    for (const v of p) expect(Math.abs(v)).toBeLessThan(0.07);
  });
});

describe('portmanteau tests', () => {
  it('reproduces Ljung-Box and Box-Pierce by hand', () => {
    const x = [1, 2, 3, 4, 5];
    expect(ljungBox(x, 2).statistic).toBeCloseTo(35 * (0.16 / 4 + 0.01 / 3), 10);
    expect(boxPierce(x, 2).statistic).toBeCloseTo(0.85, 10);
    expect(ljungBox(x, 2).df).toBe(2);
  });

  it('does not reject white noise and rejects a random walk', () => {
    expect(ljungBox(whiteNoise(500, 1, new Random(8)), 10).pValue).toBeGreaterThan(0.05);
    expect(ljungBox(randomWalk(500, 0, 1, new Random(8)), 10).pValue).toBeLessThan(1e-6);
  });
});

describe('decomposition', () => {
  it('2 x m moving average preserves a straight line', () => {
    const x = Array.from({ length: 10 }, (_, t) => 3 + 2 * t);
    const ma = centeredMovingAverage(x, 4);
    expect(ma[0]).toBeNaN();
    for (let t = 2; t < 8; t += 1) expect(ma[t]).toBeCloseTo(x[t] ?? 0, 12);
    expect(centeredMovingAverage([1, 2, 3, 4, 5], 3)[2]).toBeCloseTo(3, 12);
  });

  it('classical additive decomposition recovers exact seasonal indices', () => {
    const pattern = [3, -1, -4, 2];
    const x = Array.from({ length: 24 }, (_, t) => 10 + 0.5 * t + (pattern[t % 4] ?? 0));
    const d = classicalDecomposition(x, 4, 'aditiva');
    d.indices.forEach((v, i) => expect(v).toBeCloseTo(pattern[i] ?? 0, 10));
    for (let t = 2; t < 22; t += 1) expect(d.remainder[t]).toBeCloseTo(0, 10);
  });

  it('classical multiplicative decomposition recovers indices with mean one', () => {
    const factors = [1.2, 0.9, 0.7, 1.2];
    const x = Array.from({ length: 24 }, (_, t) => 100 * (factors[t % 4] ?? 1));
    const d = classicalDecomposition(x, 4, 'multiplicativa');
    d.indices.forEach((v, i) => expect(v).toBeCloseTo(factors[i] ?? 0, 10));
  });

  it('STL separates a smooth trend from a fixed seasonal pattern', () => {
    const pattern = [5, 2, -1, -4, -3, 1];
    const random = new Random(11);
    const x = Array.from(
      { length: 120 },
      (_, t) => 50 + 0.2 * t + (pattern[t % 6] ?? 0) + random.normal(0, 0.3),
    );
    const d = stl(x, 6, { seasonalWindow: 13 });
    d.indices.forEach((v, i) => expect(Math.abs(v - (pattern[i] ?? 0))).toBeLessThan(0.4));
    for (let t = 10; t < 110; t += 1)
      expect(Math.abs((d.trend[t] ?? 0) - (50 + 0.2 * t))).toBeLessThan(0.6);
  });

  it('robust STL leaves an outlier in the remainder and stays finite', () => {
    const pattern = [5, 2, -1, -4, -3, 1];
    const random = new Random(13);
    const x = Array.from(
      { length: 120 },
      (_, t) => 50 + (pattern[t % 6] ?? 0) + random.normal(0, 0.3) + (t === 62 ? 40 : 0),
    );
    const plain = stl(x, 6, { seasonalWindow: 7 });
    const robust = stl(x, 6, { seasonalWindow: 7, outerIterations: 5 });
    for (const v of [...robust.trend, ...robust.seasonal]) expect(Number.isFinite(v)).toBe(true);
    expect(robust.remainder[62] ?? 0).toBeGreaterThan(38);
    expect(Math.abs((robust.seasonal[62] ?? 0) - (pattern[62 % 6] ?? 0))).toBeLessThan(
      Math.abs((plain.seasonal[62] ?? 0) - (pattern[62 % 6] ?? 0)),
    );
  });
});

describe('unit root and stationarity tests', () => {
  it('uses the MacKinnon response surfaces', () => {
    const cv = dickeyFullerCriticalValues('c', 1e9);
    expect(cv['5%']).toBeCloseTo(-2.86154, 4);
    expect(dickeyFullerCriticalValues('ct', 100)['5%']).toBeCloseTo(
      -3.41049 - 4.3904 / 100 - 9.036 / 1e4 - 45.374 / 1e6,
      10,
    );
  });

  it('ADF and Phillips-Perron reject a unit root for white noise and not for a random walk', () => {
    const noise = whiteNoise(400, 1, new Random(21));
    const walk = randomWalk(400, 0, 1, new Random(21));
    const a = adfTest(noise, 2);
    expect(a.statistic).toBeLessThan(a.criticalValues['1%']);
    const b = adfTest(walk, 2);
    expect(b.statistic).toBeGreaterThan(b.criticalValues['5%']);
    const c = phillipsPerronTest(noise);
    expect(c.statistic).toBeLessThan(c.criticalValues['1%']);
    const d = phillipsPerronTest(walk);
    expect(d.statistic).toBeGreaterThan(d.criticalValues['5%']);
  });

  it('KPSS accepts stationarity of white noise and rejects it for a random walk', () => {
    const noise = kpssTest(whiteNoise(400, 1, new Random(2)));
    expect(noise.statistic).toBeLessThan(noise.criticalValues['5%']);
    const walk = kpssTest(randomWalk(400, 0, 1, new Random(5)));
    expect(walk.statistic).toBeGreaterThan(walk.criticalValues['1%']);
  });
});
