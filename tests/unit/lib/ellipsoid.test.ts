import { describe, expect, it } from 'vitest';
import { normalEllipsoid } from '../../../src/lib/distributions/ellipsoid.ts';

describe('normalEllipsoid', () => {
  it('uses the chi-square quantile with three degrees of freedom', () => {
    // qchisq(0.95, 3) = 7.814728, so the radius for unit variance is sqrt(7.814728).
    const e = normalEllipsoid(
      [1, 2, 3],
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      0.95,
    );
    for (const r of e.radii) expect(r).toBeCloseTo(Math.sqrt(7.814728), 4);
    expect(e.center).toEqual([1, 2, 3]);
  });

  it('orders the semi-axes by variance and keeps them orthonormal', () => {
    const e = normalEllipsoid(
      [0, 0, 0],
      [
        [4, 0, 0],
        [0, 9, 0],
        [0, 0, 1],
      ],
      0.5,
    );
    // qchisq(0.5, 3) = 2.365974.
    expect(e.radii[0]).toBeCloseTo(Math.sqrt(2.365974 * 9), 4);
    expect(e.radii[1]).toBeCloseTo(Math.sqrt(2.365974 * 4), 4);
    expect(e.radii[2]).toBeCloseTo(Math.sqrt(2.365974), 4);
    expect(Math.abs(e.axes[0][1])).toBeCloseTo(1, 8);
    const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);
    expect(dot(e.axes[0], e.axes[1])).toBeCloseTo(0, 8);
    expect(dot(e.axes[2], e.axes[2])).toBeCloseTo(1, 8);
  });

  it('follows the correlation direction', () => {
    const e = normalEllipsoid(
      [0, 0, 0],
      [
        [1, 0.8, 0],
        [0.8, 1, 0],
        [0, 0, 1],
      ],
      0.9,
    );
    // The leading eigenvector of a positive correlation is (1, 1, 0) / sqrt(2) with eigenvalue 1.8.
    expect(Math.abs(e.axes[0][0])).toBeCloseTo(Math.SQRT1_2, 6);
    expect(Math.abs(e.axes[0][1])).toBeCloseTo(Math.SQRT1_2, 6);
    expect(e.radii[0]).toBeCloseTo(Math.sqrt(6.251389 * 1.8), 3);
  });
});

describe('normalEllipsoid validation', () => {
  it('rejects probabilities outside (0, 1)', () => {
    const identity = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    expect(() => normalEllipsoid([0, 0, 0], identity, 0)).toThrow(RangeError);
    expect(() => normalEllipsoid([0, 0, 0], identity, 1)).toThrow(RangeError);
  });
});
