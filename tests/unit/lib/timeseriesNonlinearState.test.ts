import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  bayesianOnlineChangePoint,
  ekfRangeBearingStep,
  hamiltonFilter,
  linearizedTransform,
  rangeBearingJacobian,
  sigmaPoints,
  unscentedTransform,
} from '../../../src/lib/timeseries/index.ts';

describe('nonlinear state filters', () => {
  it('gives the Jacobian of the range at (3, 4)', () => {
    const j = rangeBearingJacobian(3, 4);
    expect(j[0]?.[0]).toBeCloseTo(0.6, 12);
    expect(j[0]?.[1]).toBeCloseTo(0.8, 12);
  });

  it('reproduces the unscented example for x^2', () => {
    const g = { mean: [0], cov: [[1]] };
    const sp = sigmaPoints(g, 2);
    expect(sp.points.map((p) => p[0])).toEqual([0, Math.sqrt(3), -Math.sqrt(3)]);
    expect(sp.meanWeights[0]).toBeCloseTo(2 / 3, 12);
    const u = unscentedTransform(g, (x) => [(x[0] ?? 0) ** 2], 2);
    expect(u.mean[0]).toBeCloseTo(1, 12);
    const lin = linearizedTransform(
      g,
      (x) => [(x[0] ?? 0) ** 2],
      (x) => [[2 * (x[0] ?? 0)]],
    );
    expect(lin.mean[0]).toBe(0);
  });

  it('pulls the EKF estimate toward a range measurement', () => {
    const f = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ];
    const q = f.map((r, i) => r.map((_, j) => (i === j ? 0.01 : 0)));
    const prior = { mean: [3, 4, 0, 0], cov: f.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))) };
    const out = ekfRangeBearingStep(
      prior,
      f,
      q,
      [
        [0.01, 0],
        [0, 0.0001],
      ],
      [5.5, Math.atan2(4, 3)],
    );
    expect(out.innovation[0]).toBeCloseTo(0.5, 10);
    const r = Math.hypot(out.filtered.mean[0] ?? 0, out.filtered.mean[1] ?? 0);
    expect(r).toBeGreaterThan(5.3);
  });

  it('reproduces the first Hamilton filter step of the example', () => {
    const spec = {
      means: [1, -0.5],
      sds: [0.5, 0.8],
      transition: [
        [0.95, 0.05],
        [0.2, 0.8],
      ],
    };
    const out = hamiltonFilter([0, -0.6], spec, [0.9, 0.1]);
    // The first observation is not used for the example; start from the prior 0.9 and 0.1 directly.
    const step = hamiltonFilter([-0.6], spec, [0.875, 0.125]);
    expect(step.filtered[0]?.[1]).toBeCloseTo(0.936, 2);
    expect(out.smoothed[1]?.[0]).toBeCloseTo(out.filtered[1]?.[0] ?? 0, 12);
  });

  it('detects a mean shift with the online Bayesian method', () => {
    const random = new Random(2);
    const y = Array.from({ length: 120 }, (_, t) => (t < 60 ? 0 : 3) + random.normal());
    const out = bayesianOnlineChangePoint(y, 100, 0, 3, 1);
    expect(out.mapRun[110]).toBeGreaterThan(40);
    expect(out.mapRun[110]).toBeLessThan(55);
    expect(Math.max(...out.recentChange.slice(60, 70))).toBeGreaterThan(0.5);
  });
});
