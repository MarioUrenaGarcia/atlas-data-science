import { eigenSymmetric } from '../../../lib/linalg/index.ts';
import type { Vec3 } from './space.ts';

export type Matrix3 = readonly [Vec3, Vec3, Vec3];

export type Matrix2 = readonly [readonly [number, number], readonly [number, number]];

/** A 2x2 matrix acts on the plane z = 0 and leaves z alone, so it embeds as a block. */
export function toMatrix3(m: Matrix3 | Matrix2): Matrix3 {
  if (m.length === 3) return m as Matrix3;
  const [[a, b], [c, d]] = m as Matrix2;
  return [
    [a, b, 0],
    [c, d, 0],
    [0, 0, 1],
  ];
}

export function isPlanar(m: Matrix3 | Matrix2 | undefined): boolean {
  return m !== undefined && m.length === 2;
}

export const IDENTITY3: Matrix3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** (1 - t) I + t A: the straight path from the identity to A, used to animate a linear map. */
export function interpolateMatrix(a: Matrix3, t: number): Matrix3 {
  const entry = (i: number, j: number) => (1 - t) * (i === j ? 1 : 0) + t * (a[i]?.[j] ?? 0);
  const row = (i: number): Vec3 => [entry(i, 0), entry(i, 1), entry(i, 2)];
  return [row(0), row(1), row(2)];
}

export function applyMatrix3(m: Matrix3, v: Vec3): Vec3 {
  const row = (i: number) =>
    (m[i]?.[0] ?? 0) * v[0] + (m[i]?.[1] ?? 0) * v[1] + (m[i]?.[2] ?? 0) * v[2];
  return [row(0), row(1), row(2)];
}

export function determinant3(m: Matrix3): number {
  const [a, b, c] = m;
  return (
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0])
  );
}

/**
 * Semi-axes of the ellipsoid A S, where S is the unit sphere: the left
 * singular vectors of A scaled by the singular values. They are the
 * eigenvectors of A Aᵀ, whose eigenvalues are the squared singular values.
 */
export function imageSemiAxes(a: Matrix3): Vec3[] {
  const aat = [0, 1, 2].map((i) =>
    [0, 1, 2].map((j) => [0, 1, 2].reduce((s, k) => s + (a[i]?.[k] ?? 0) * (a[j]?.[k] ?? 0), 0)),
  );
  const { values, vectors } = eigenSymmetric(aat);
  return [0, 1, 2].map((k) => {
    const sigma = Math.sqrt(Math.max(0, values[k] ?? 0));
    return [
      (vectors[0]?.[k] ?? 0) * sigma,
      (vectors[1]?.[k] ?? 0) * sigma,
      (vectors[2]?.[k] ?? 0) * sigma,
    ] as Vec3;
  });
}
