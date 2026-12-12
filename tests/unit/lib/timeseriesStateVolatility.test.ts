import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  constantVelocityModel,
  cusum,
  garchFilter,
  garchUnconditionalVariance,
  historicalExpectedShortfall,
  historicalVar,
  kalmanFilter,
  kalmanStep,
  localLevelModel,
  localLevelSteadyGain,
  logReturns,
  normalExpectedShortfall,
  normalVar,
  pelt,
  rtsSmoother,
  simpleReturns,
  simulateGarch,
  simulateStateSpace,
} from '../../../src/lib/timeseries/index.ts';

describe('returns and risk', () => {
  it('log returns add up to the log of the total change', () => {
    const p = [100, 110, 99, 120];
    expect(simpleReturns(p)[0]).toBeCloseTo(0.1, 12);
    const r = logReturns(p);
    expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(Math.log(1.2), 12);
  });

  it('normal VaR and expected shortfall at 95 %', () => {
    expect(normalVar(0, 1, 0.95)).toBeCloseTo(1.6449, 3);
    expect(normalExpectedShortfall(0, 1, 0.95)).toBeCloseTo(2.0627, 3);
  });

  it('historical VaR and expected shortfall of a uniform grid', () => {
    const r = Array.from({ length: 101 }, (_, i) => -0.05 + i / 1000);
    expect(historicalVar(r, 0.95)).toBeCloseTo(0.045, 10);
    expect(historicalExpectedShortfall(r, 0.95)).toBeGreaterThan(historicalVar(r, 0.95));
  });

  it('GARCH(1,1) sample variance is near the unconditional variance', () => {
    const spec = { omega: 0.05, alpha: [0.1], beta: [0.85] };
    const path = simulateGarch(spec, 40000, new Random(6));
    const v = path.returns.reduce((a, x) => a + x * x, 0) / path.returns.length;
    expect(v).toBeCloseTo(garchUnconditionalVariance(0.05, 0.1, 0.85), 0);
    expect(Math.abs(v / 1 - 1)).toBeLessThan(0.1);
  });

  it('GARCH filter follows the recursion', () => {
    const v = garchFilter([1, -2, 0.5], 0.1, 0.2, 0.7);
    expect(v[1]).toBeCloseTo(0.1 + 0.2 * 1 + 0.7 * (v[0] ?? 0), 12);
    expect(v[2]).toBeCloseTo(0.1 + 0.2 * 4 + 0.7 * (v[1] ?? 0), 12);
  });
});

describe('Kalman filter', () => {
  it('matches a hand computed scalar step', () => {
    const s = kalmanStep(localLevelModel(1, 1), [0], [[1]], [2]);
    expect(s.predictedCov[0]?.[0]).toBeCloseTo(2, 12);
    expect(s.gain[0]?.[0]).toBeCloseTo(2 / 3, 12);
    expect(s.filteredMean[0]).toBeCloseTo(4 / 3, 12);
    expect(s.filteredCov[0]?.[0]).toBeCloseTo(2 / 3, 12);
  });

  it('local level gain converges to its steady state', () => {
    const q = 0.25;
    const obs = Array.from({ length: 60 }, () => [0]);
    const run = kalmanFilter(localLevelModel(q, 1), obs, [0], [[10]]);
    expect(run.steps[59]?.gain[0]?.[0]).toBeCloseTo(localLevelSteadyGain(q), 8);
  });

  it('skips the update for missing observations', () => {
    const s = kalmanStep(localLevelModel(1, 1), [3], [[1]], [NaN]);
    expect(s.filteredMean[0]).toBe(3);
    expect(s.filteredCov[0]?.[0]).toBe(2);
  });

  it('smoothed variances are not larger than filtered ones', () => {
    const model = constantVelocityModel(1, 0.1, 4);
    const sim = simulateStateSpace(model, [0, 1], 50, new Random(2));
    const run = kalmanFilter(
      model,
      sim.observations,
      [0, 0],
      [
        [10, 0],
        [0, 10],
      ],
    );
    const smooth = rtsSmoother(model, run);
    smooth.forEach((s, t) => {
      expect(s.cov[0]?.[0] ?? 0).toBeLessThanOrEqual(
        (run.steps[t]?.filteredCov[0]?.[0] ?? 0) + 1e-9,
      );
    });
    const errF = run.steps.reduce(
      (a, s, t) => a + ((s.filteredMean[0] ?? 0) - (sim.states[t]?.[0] ?? 0)) ** 2,
      0,
    );
    const errS = smooth.reduce(
      (a, s, t) => a + ((s.mean[0] ?? 0) - (sim.states[t]?.[0] ?? 0)) ** 2,
      0,
    );
    expect(errS).toBeLessThan(errF);
  });
});

describe('change points', () => {
  it('CUSUM signals soon after a shift in mean', () => {
    const x = [...Array.from({ length: 30 }, () => 0), ...Array.from({ length: 30 }, () => 2)];
    const r = cusum(x, 0, 0.5, 4);
    expect(r.detectedAt).toBe(32);
  });

  it('PELT finds the two changes of a piecewise constant series', () => {
    const random = new Random(1);
    const x = [
      ...Array.from({ length: 40 }, () => random.normal(0, 0.5)),
      ...Array.from({ length: 40 }, () => random.normal(4, 0.5)),
      ...Array.from({ length: 40 }, () => random.normal(1, 0.5)),
    ];
    expect(pelt(x, 3 * Math.log(120) * 0.25)).toEqual([40, 80]);
  });
});
