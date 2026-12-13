import { describe, expect, it } from 'vitest';
import {
  applyMatrix3,
  determinant3,
  imageSemiAxes,
  interpolateMatrix,
  toMatrix3,
  type Matrix3,
} from '../../../src/visualizations/core/three/linearMath.ts';

const A: Matrix3 = [
  [2, 1, 0],
  [0, 1, 0],
  [0, 0, 3],
];

describe('linear space math', () => {
  it('interpolates from the identity to A', () => {
    expect(interpolateMatrix(A, 0)).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(interpolateMatrix(A, 1)).toEqual(A);
    expect(interpolateMatrix(A, 0.5)[0]).toEqual([1.5, 0.5, 0]);
  });

  it('applies the matrix and computes the determinant', () => {
    expect(applyMatrix3(A, [1, 1, 1])).toEqual([3, 1, 3]);
    // The unit cube becomes a parallelepiped of volume |det A| = 2 * 1 * 3 = 6.
    expect(determinant3(A)).toBe(6);
  });

  it('gives semi-axes whose lengths are the singular values', () => {
    const lengths = imageSemiAxes(A)
      .map((v) => Math.hypot(...v))
      .sort((a, b) => b - a);
    // Singular values of A: 3 and those of [[2, 1], [0, 1]], whose squares are 3 ± sqrt(5).
    expect(lengths[0]).toBeCloseTo(3, 10);
    expect(lengths[1]).toBeCloseTo(Math.sqrt(3 + Math.sqrt(5)), 10);
    expect(lengths[2]).toBeCloseTo(Math.sqrt(3 - Math.sqrt(5)), 10);
    expect((lengths[0] ?? 0) * (lengths[1] ?? 0) * (lengths[2] ?? 0)).toBeCloseTo(6, 10);
  });
});

describe('planar maps', () => {
  it('embeds a 2x2 matrix as a block that leaves z alone', () => {
    const m = toMatrix3([
      [2, 1],
      [0, 1],
    ]);
    expect(m).toEqual([
      [2, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(determinant3(m)).toBe(2);
    // The semi-axes in the plane are the singular values of the 2x2 block; z keeps length 1.
    const inPlane = imageSemiAxes(m)
      .filter((v) => Math.abs(v[2]) < 1e-9)
      .map((v) => Math.hypot(...v))
      .sort((a, b) => b - a);
    expect(inPlane[0]).toBeCloseTo(Math.sqrt(3 + Math.sqrt(5)), 10);
    expect(inPlane[1]).toBeCloseTo(Math.sqrt(3 - Math.sqrt(5)), 10);
  });
});
