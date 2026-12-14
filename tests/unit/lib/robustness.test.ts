import { describe, expect, it } from 'vitest';
import {
  determinant2,
  gaussian2,
  irlsWeight,
  ladLine,
  locationEstimate,
  mahalanobis2,
  mcdTrace,
  mLocationTrace,
  mRegressionTrace,
  ransacIterations,
  ransacTrace,
  scaleEstimate,
  sensitivityCurve,
  weightedLine,
} from '../../../src/lib/inference/robustness.ts';
import { Random } from '../../../src/lib/random/index.ts';
import { mean, median } from '../../../src/lib/stats/index.ts';

describe('location M-estimates', () => {
  it('Huber weights are 1 inside k and k/|u| outside; Tukey weights vanish beyond k', () => {
    expect(irlsWeight('huber', 1, 1.345)).toBe(1);
    expect(irlsWeight('huber', 2.69, 1.345)).toBeCloseTo(0.5, 12);
    expect(irlsWeight('tukey', 5, 4.685)).toBe(0);
    expect(irlsWeight('tukey', 0, 4.685)).toBe(1);
  });

  it('the IRLS trace converges and resists one gross outlier', () => {
    const data = [9.8, 10.1, 10.0, 9.9, 10.2, 10.3, 9.7, 50];
    const trace = mLocationTrace(data, 'huber', 1.345, 40);
    const last = trace[trace.length - 1]?.estimate ?? NaN;
    expect(Math.abs(last - 10)).toBeLessThan(0.3);
    expect(mean(data)).toBeGreaterThan(14);
    expect(locationEstimate('tukey', data)).toBeCloseTo(10, 0);
    expect(trace[0]?.estimate).toBe(median(data));
  });

  it('scale estimators agree on clean normal-like data and differ under contamination', () => {
    const g = new Random(3);
    const clean = Array.from({ length: 4000 }, () => g.normal(0, 2));
    expect(scaleEstimate('desviacion', clean)).toBeCloseTo(2, 1);
    expect(scaleEstimate('mad', clean)).toBeCloseTo(2, 1);
    expect(scaleEstimate('ric', clean)).toBeCloseTo(2, 1);
    const dirty = [...clean.slice(0, 900), ...Array.from({ length: 100 }, () => 100)];
    expect(scaleEstimate('desviacion', dirty)).toBeGreaterThan(20);
    expect(scaleEstimate('mad', dirty)).toBeLessThan(3);
  });

  it('the sensitivity curve of the mean is z - mean', () => {
    const data = [1, 2, 3, 4];
    expect(sensitivityCurve(data, mean, 10)).toBeCloseTo(10 - 2.5, 12);
  });
});

describe('robust regression', () => {
  const x = Array.from({ length: 20 }, (_, i) => i);
  const y = x.map((v) => 2 + 0.5 * v);

  it('weighted least squares recovers an exact line', () => {
    const line = weightedLine(
      x,
      y,
      x.map(() => 1),
    );
    expect(line.intercept).toBeCloseTo(2, 10);
    expect(line.slope).toBeCloseTo(0.5, 10);
  });

  it('LAD and bisquare regression ignore vertical outliers', () => {
    const dirty = y.map((v, i) => (i % 7 === 3 ? v + 30 : v));
    const lad = ladLine(x, dirty);
    expect(lad.slope).toBeCloseTo(0.5, 2);
    const trace = mRegressionTrace(x, dirty, 'tukey', lad);
    const last = trace[trace.length - 1]?.line;
    expect(last?.slope).toBeCloseTo(0.5, 3);
    expect(trace[trace.length - 1]?.weights[3]).toBe(0);
  });

  it('RANSAC finds the line and the iteration formula', () => {
    const noisy = y.map((v, i) => (i < 6 ? v + 20 + i : v));
    const steps = ransacTrace(new Random(5), x, noisy, 40, 0.1);
    const best = steps[steps.length - 1];
    expect(best?.bestInliers).toBe(14);
    expect(best?.best.slope).toBeCloseTo(0.5, 10);
    expect(ransacIterations(0.5, 2, 0.99)).toBe(17);
  });
});

describe('minimum covariance determinant', () => {
  it('Mahalanobis distance and determinant of a 2D gaussian', () => {
    const fit = { center: [0, 0] as [number, number], cov: [4, 0, 1] as [number, number, number] };
    expect(determinant2(fit)).toBe(4);
    expect(mahalanobis2(fit, [2, 1])).toBeCloseTo(2, 12);
  });

  it('C-steps never increase the determinant and drop a far cluster', () => {
    const g = new Random(8);
    const good = Array.from(
      { length: 40 },
      () => [g.normal(0, 1), g.normal(0, 1)] as [number, number],
    );
    const bad = Array.from(
      { length: 10 },
      () => [g.normal(8, 0.3), g.normal(8, 0.3)] as [number, number],
    );
    const points = [...good, ...bad];
    const start = Array.from({ length: 30 }, (_, i) => i + 20);
    const trace = mcdTrace(points, 30, start, 10);
    for (let k = 1; k < trace.length; k += 1) {
      expect(trace[k]?.determinant ?? 0).toBeLessThanOrEqual(
        (trace[k - 1]?.determinant ?? 0) + 1e-9,
      );
    }
    const final = trace[trace.length - 1];
    expect(final?.subset.every((i) => i < 40)).toBe(true);
    expect(gaussian2(points).cov[0]).toBeGreaterThan(final?.fit.cov[0] ?? 0);
  });
});
