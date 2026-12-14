import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { mean, variance } from '../../../src/lib/stats/index.ts';
import {
  brownianBridge,
  brownianPath,
  embeddedWalk,
  firstPassageCdf,
  firstPassageDensity,
  firstPassageMean,
  hittingProbability,
  logLogSlope,
  reflectAfterHit,
  refineBrownian,
  runningItoIntegral,
  runningQuadraticVariation,
  signChanges,
  simulateFirstPassage,
  stochasticSums,
  variationSum,
  walkAtGrid,
} from '../../../src/lib/stochastic/brownian.ts';

describe('Brownian paths', () => {
  it('have N(0, t) marginals and independent increments', () => {
    const random = new Random(11);
    const paths = Array.from({ length: 4000 }, () => brownianPath(20, 2, random));
    const at1 = paths.map((p) => p[10] ?? 0);
    const at2 = paths.map((p) => p[20] ?? 0);
    expect(mean(at2)).toBeCloseTo(0, 1);
    expect(Math.abs(variance(at1) - 1)).toBeLessThan(0.08);
    expect(Math.abs(variance(at2) - 2)).toBeLessThan(0.15);
    // Cov(W_1, W_2) = min(1, 2) = 1.
    const cov = mean(at1.map((x, i) => x * (at2[i] ?? 0)));
    expect(cov).toBeCloseTo(1, 1);
  });

  it('refinement keeps old points and gives midpoints the bridge variance h / 4', () => {
    const random = new Random(3);
    const coarse = brownianPath(4, 1, random);
    const fine = refineBrownian(coarse, 1, random);
    expect(fine.length).toBe(9);
    for (let i = 0; i <= 4; i += 1) expect(fine[2 * i]).toBe(coarse[i]);
    const deviations: number[] = [];
    for (let r = 0; r < 4000; r += 1) {
      const p = brownianPath(1, 1, random);
      const q = refineBrownian(p, 1, random);
      deviations.push((q[1] ?? 0) - ((p[0] ?? 0) + (p[1] ?? 0)) / 2);
    }
    expect(variance(deviations)).toBeCloseTo(0.25, 1);
  });

  it('bridges are pinned at both ends with variance s (1 - s) L in the middle', () => {
    const random = new Random(5);
    const mids: number[] = [];
    for (let r = 0; r < 4000; r += 1) {
      const bridge = brownianBridge(1, -1, 2, 20, random);
      expect(bridge[0]).toBeCloseTo(1, 12);
      expect(bridge[20]).toBeCloseTo(-1, 12);
      mids.push(bridge[10] ?? 0);
    }
    expect(mean(mids)).toBeCloseTo(0, 1);
    // Var at s = 1/2 of a bridge of length 2: 2 * 1/2 * 1/2 = 0.5.
    expect(variance(mids)).toBeCloseTo(0.5, 1);
  });
});

describe('Skorokhod embedding of a random walk', () => {
  it('takes fair steps of size h at mean time h^2', () => {
    const random = new Random(8);
    const path = brownianPath(200000, 4, random);
    const h = 0.1;
    const walk = embeddedWalk(path, 4, h);
    const steps = walk.slice(1).map((point, i) => point.value - (walk[i]?.value ?? 0));
    for (const step of steps) expect(Math.abs(Math.abs(step) - h)).toBeLessThan(1e-9);
    expect(Math.abs(mean(steps))).toBeLessThan(0.02);
    // About T / h^2 = 400 steps.
    expect(walk.length).toBeGreaterThan(300);
    expect(walk.length).toBeLessThan(520);
    expect(walkAtGrid(walk, 0, 100)).toBe(0);
  });
});

describe('variation sums', () => {
  it('quadratic variation tends to T while total variation grows', () => {
    const random = new Random(21);
    const path = brownianPath(2 ** 16, 2, random);
    expect(variationSum(path, 1, 2)).toBeCloseTo(2, 1);
    expect(variationSum(path, 1, 1)).toBeGreaterThan(4 * variationSum(path, 64, 1));
    const running = runningQuadraticVariation(path);
    expect(running[path.length - 1]).toBeCloseTo(variationSum(path, 1, 2), 10);
  });

  it('counts sign changes', () => {
    expect(signChanges([1, -1, -2, 0, 3, 4, -1])).toBe(3);
  });
});

describe('first passage of Brownian motion', () => {
  it('density integrates to the cdf', () => {
    const a = 1.5;
    let integral = 0;
    const steps = 20000;
    const t = 3;
    for (let i = 0; i < steps; i += 1) {
      const s = ((i + 0.5) * t) / steps;
      integral += (firstPassageDensity(a, s, 0.4, 1.2) * t) / steps;
    }
    expect(integral).toBeCloseTo(firstPassageCdf(a, t, 0.4, 1.2), 4);
  });

  it('matches the reflection principle and known limits', () => {
    // 2 (1 - Phi(1)) = 0.31731.
    expect(firstPassageCdf(1, 1)).toBeCloseTo(0.31731, 4);
    expect(firstPassageCdf(-1, 1)).toBeCloseTo(0.31731, 4);
    expect(firstPassageCdf(1, 1e6)).toBeCloseTo(1, 2);
    expect(firstPassageCdf(1, 1e7, -0.5)).toBeCloseTo(Math.exp(-1), 4);
    expect(hittingProbability(1, -0.5)).toBeCloseTo(Math.exp(-1), 12);
    expect(hittingProbability(1, 0.5)).toBe(1);
    expect(firstPassageMean(2, 0.5)).toBe(4);
    expect(firstPassageMean(2, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  it('simulated hitting times follow the exact law despite the grid', () => {
    const random = new Random(13);
    let hits = 0;
    const total = 6000;
    for (let i = 0; i < total; i += 1) {
      const passage = simulateFirstPassage(1, 0, 1, 0.02, 1, random);
      if (passage.time !== null) hits += 1;
    }
    expect(hits / total).toBeCloseTo(0.3173, 1);
    expect(Math.abs(hits / total - 0.3173)).toBeLessThan(0.02);
  });

  it('reflects the path after the hit', () => {
    const path = Float64Array.from([0, 0.5, 1.2, 0.8, 2]);
    expect(Array.from(reflectAfterHit(path, 1))).toEqual([0, 0.5, 2 - 1.2, 2 - 0.8, 0]);
  });
});

describe('stochastic integral sums', () => {
  it('telescope to the Itô and Stratonovich values', () => {
    const random = new Random(17);
    const path = brownianPath(1000, 1, random);
    const wT = path[1000] ?? 0;
    const q = variationSum(path, 1, 2);
    const sums = stochasticSums(path);
    expect(sums.left).toBeCloseTo((wT * wT - q) / 2, 10);
    expect(sums.midpoint).toBeCloseTo((wT * wT) / 2, 10);
    expect(sums.right).toBeCloseTo((wT * wT + q) / 2, 10);
    expect(runningItoIntegral(path)[1000]).toBeCloseTo(sums.left, 10);
  });

  it('satisfy the Itô isometry E[(int W dW)^2] = T^2 / 2', () => {
    const random = new Random(23);
    const values: number[] = [];
    for (let r = 0; r < 4000; r += 1)
      values.push(stochasticSums(brownianPath(200, 2, random)).left);
    expect(mean(values)).toBeCloseTo(0, 1);
    expect(mean(values.map((v) => v * v))).toBeCloseTo(2, 0);
    expect(Math.abs(mean(values.map((v) => v * v)) - 2)).toBeLessThan(0.2);
  });
});

describe('log-log slope', () => {
  it('recovers a power law exponent', () => {
    const points = [1, 2, 4, 8].map((x) => ({ x, y: 3 * x ** 0.5 }));
    expect(logLogSlope(points)).toBeCloseTo(0.5, 10);
  });
});
