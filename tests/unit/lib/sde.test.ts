import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { mean, variance } from '../../../src/lib/stats/index.ts';
import { logLogSlope } from '../../../src/lib/stochastic/brownian.ts';
import {
  brownianIncrements,
  cirEulerStep,
  cirExactStep,
  cirMean,
  cirStationary,
  cirVariance,
  coarsen,
  fellerHolds,
  fokkerPlanckStep,
  fokkerPlanckTimeStep,
  gaussianOnGrid,
  gbmErrorStudy,
  gbmExact,
  gbmSde,
  gridMass,
  integrate,
  milsteinStep,
  ouAutocovariance,
  ouMean,
  ouVariance,
  stationaryOnGrid,
} from '../../../src/lib/stochastic/sde.ts';

describe('numerical schemes', () => {
  it('Milstein adds the correction term to Euler-Maruyama', () => {
    const sde = gbmSde(0.1, 0.5);
    const x = milsteinStep(sde, 2, 0.01, 0.2);
    expect(x).toBeCloseTo(
      2 + 0.1 * 2 * 0.01 + 0.5 * 2 * 0.2 + 0.5 * (0.5 * 2) * 0.5 * (0.04 - 0.01),
      12,
    );
  });

  it('coarsening sums increments', () => {
    expect(Array.from(coarsen([1, 2, 3, 4, 5, 6], 2))).toEqual([3, 7, 11]);
  });

  it('converge to the exact GBM solution driven by the same noise', () => {
    const random = new Random(4);
    const increments = brownianIncrements(4096, 1 / 4096, random);
    let w = 0;
    for (const d of increments) w += d;
    const exact = gbmExact(1, 0.05, 0.4, 1, w);
    const em = integrate(gbmSde(0.05, 0.4), 1, increments, 1 / 4096, 'euler-maruyama');
    const mil = integrate(gbmSde(0.05, 0.4), 1, increments, 1 / 4096, 'milstein');
    expect(Math.abs((em[4096] ?? 0) - exact)).toBeLessThan(0.05);
    expect(Math.abs((mil[4096] ?? 0) - exact)).toBeLessThan(0.002);
  });

  it('have strong orders 1/2 (Euler-Maruyama) and 1 (Milstein)', () => {
    const levels = [3, 4, 5, 6, 7];
    const em = gbmErrorStudy('euler-maruyama', 0.1, 0.8, 1, 1, levels, 600, new Random(9));
    const mil = gbmErrorStudy('milstein', 0.1, 0.8, 1, 1, levels, 600, new Random(9));
    const emSlope = logLogSlope(em.map((p) => ({ x: p.dt, y: p.strong })));
    const milSlope = logLogSlope(mil.map((p) => ({ x: p.dt, y: p.strong })));
    expect(Math.abs(emSlope - 0.5)).toBeLessThan(0.15);
    expect(Math.abs(milSlope - 1)).toBeLessThan(0.15);
    for (let i = 0; i < levels.length; i += 1) {
      expect(mil[i]?.strong ?? 0).toBeLessThan(em[i]?.strong ?? 0);
    }
  });
});

describe('Ornstein-Uhlenbeck moments', () => {
  it('relax to the stationary law', () => {
    expect(ouMean(3, 2, 1, 0)).toBe(3);
    expect(ouMean(3, 2, 1, 50)).toBeCloseTo(1, 10);
    expect(ouVariance(2, 1, 50)).toBeCloseTo(0.25, 10);
    expect(ouAutocovariance(2, 1, 0.5)).toBeCloseTo(0.25 * Math.exp(-1), 12);
  });
});

describe('Cox-Ingersoll-Ross', () => {
  const p = { kappa: 1.5, theta: 0.04, sigma: 0.2 };

  it('checks the Feller condition', () => {
    expect(fellerHolds(p)).toBe(true);
    expect(fellerHolds({ kappa: 0.5, theta: 0.02, sigma: 0.4 })).toBe(false);
  });

  it('exact transitions have the known mean and variance and stay non-negative', () => {
    const random = new Random(31);
    const x0 = 0.08;
    const t = 0.5;
    const values = Array.from({ length: 20000 }, () => cirExactStep(x0, p, t, random));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(mean(values)).toBeCloseTo(cirMean(x0, p, t), 3);
    expect(variance(values) / cirVariance(x0, p, t)).toBeCloseTo(1, 1);
  });

  it('the stationary law is Gamma with mean theta', () => {
    const { shape, rate } = cirStationary(p);
    expect(shape / rate).toBeCloseTo(0.04, 12);
    // theta sigma^2 / (2 kappa).
    expect(shape / (rate * rate)).toBeCloseTo((0.04 * 0.04) / 3, 12);
    expect(cirVariance(0.1, p, 200)).toBeCloseTo(shape / (rate * rate), 10);
  });

  it('plain Euler can go negative when the Feller condition fails', () => {
    const q = { kappa: 0.5, theta: 0.02, sigma: 0.6 };
    const random = new Random(2);
    let negative = 0;
    for (let r = 0; r < 200; r += 1) {
      let x = 0.02;
      for (let i = 0; i < 200; i += 1) {
        x = cirEulerStep(x, q, 0.01, Math.sqrt(0.01) * random.normal());
        if (x < 0) negative += 1;
      }
    }
    expect(negative).toBeGreaterThan(0);
  });
});

describe('Fokker-Planck solver', () => {
  it('conserves mass and relaxes Ornstein-Uhlenbeck to N(mu, sigma^2 / (2 theta))', () => {
    const n = 161;
    const x = Float64Array.from({ length: n }, (_, i) => -4 + (8 * i) / (n - 1));
    const drift = (v: number) => 1.5 * (0.5 - v);
    const diffusion = () => 1;
    let p = gaussianOnGrid(x, -2, 0.2);
    const dx = (x[1] ?? 0) - (x[0] ?? 0);
    const dt = fokkerPlanckTimeStep(x, drift, diffusion);
    const steps = Math.ceil(6 / dt);
    for (let i = 0; i < steps; i += 1) p = fokkerPlanckStep(p, x, dt, drift, diffusion);
    expect(gridMass(p, dx)).toBeCloseTo(1, 6);
    let m = 0;
    let s = 0;
    for (let i = 0; i < n; i += 1) {
      m += (x[i] ?? 0) * (p[i] ?? 0) * dx;
      s += (x[i] ?? 0) ** 2 * (p[i] ?? 0) * dx;
    }
    expect(m).toBeCloseTo(0.5, 2);
    expect(s - m * m).toBeCloseTo(1 / 3, 1);
    const stationary = stationaryOnGrid(x, drift, 1);
    let distance = 0;
    for (let i = 0; i < n; i += 1) distance += Math.abs((p[i] ?? 0) - (stationary[i] ?? 0)) * dx;
    expect(distance).toBeLessThan(0.05);
  });
});
