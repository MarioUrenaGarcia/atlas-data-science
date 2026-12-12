import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  besagL,
  dispersion,
  inhibitionPattern,
  nearestNeighborDistances,
  poissonMeanNearestNeighbor,
  poissonNearestNeighborCdf,
  poissonPattern,
  quadratCounts,
  ripleyK,
  thinnedPattern,
  thomasPattern,
  torusDistance,
} from '../../../src/lib/stochastic/spatial.ts';

describe('spatial Poisson process', () => {
  it('has Poisson quadrat counts with dispersion index near one', () => {
    const points = poissonPattern(400, 1, 1, new Random(3));
    const counts = quadratCounts(points, 10, 1, 1);
    expect(counts.reduce((t, v) => t + v, 0)).toBe(points.length);
    const { mean, index } = dispersion(counts);
    expect(Math.abs(mean - 4)).toBeLessThan(0.5);
    expect(Math.abs(index - 1)).toBeLessThan(0.35);
  });

  it('has nearest-neighbor distances with mean 1 / (2 sqrt(lambda))', () => {
    const points = poissonPattern(1000, 1, 1, new Random(8));
    const distances = nearestNeighborDistances(points, 1, 1);
    const mean = distances.reduce((t, v) => t + v, 0) / distances.length;
    expect(Math.abs(mean - poissonMeanNearestNeighbor(1000)) / mean).toBeLessThan(0.05);
    expect(poissonNearestNeighborCdf(1000, 0)).toBe(0);
    expect(poissonNearestNeighborCdf(1 / Math.PI, 1)).toBeCloseTo(1 - Math.exp(-1), 12);
  });

  it('has K(r) close to pi r^2', () => {
    const points = poissonPattern(800, 1, 1, new Random(10));
    const [k1, k2] = ripleyK(points, [0.05, 0.1], 1, 1);
    expect(Math.abs((k1 ?? 0) / (Math.PI * 0.0025) - 1)).toBeLessThan(0.12);
    expect(Math.abs(besagL(k2 ?? 0) - 0.1)).toBeLessThan(0.006);
  });

  it('measures distances on the torus', () => {
    expect(torusDistance({ x: 0.05, y: 0.5 }, { x: 0.95, y: 0.5 }, 1, 1)).toBeCloseTo(0.1, 12);
  });
});

describe('clustered and regular patterns', () => {
  it('clusters have K above pi r^2 and overdispersed counts', () => {
    const points = thomasPattern(20, 15, 0.03, 1, 1, new Random(4));
    const [k] = ripleyK(points, [0.05], 1, 1);
    expect(k ?? 0).toBeGreaterThan(2 * Math.PI * 0.0025);
    expect(dispersion(quadratCounts(points, 8, 1, 1)).index).toBeGreaterThan(2);
  });

  it('inhibition keeps every pair at least the radius apart', () => {
    const points = inhibitionPattern(150, 0.05, 1, 1, new Random(6));
    expect(points.length).toBe(150);
    expect(Math.min(...nearestNeighborDistances(points, 1, 1))).toBeGreaterThanOrEqual(0.05);
    expect(dispersion(quadratCounts(points, 5, 1, 1)).index).toBeLessThan(1);
  });

  it('thinning keeps the integral of the intensity on average', () => {
    const random = new Random(14);
    const intensity = (x: number) => 200 * x;
    const counts = Array.from(
      { length: 400 },
      () => thinnedPattern(intensity, 200, 1, 1, random).filter((p) => p.accepted).length,
    );
    const mean = counts.reduce((t, v) => t + v, 0) / counts.length;
    expect(Math.abs(mean - 100)).toBeLessThan(1.5);
  });
});
