import { eigenSymmetric, solve, type Matrix, type Vector } from '../linalg/index.ts';

/** Fourier basis on [0, 1]: 1, sqrt2 sin(2πkt), sqrt2 cos(2πkt), orthonormal in L². */
export function fourierBasis(t: number, size: number): Vector {
  return Array.from({ length: size }, (_, b) => {
    if (b === 0) return 1;
    const k = Math.ceil(b / 2);
    return (
      Math.SQRT2 * (b % 2 === 1 ? Math.sin(2 * Math.PI * k * t) : Math.cos(2 * Math.PI * k * t))
    );
  });
}

/**
 * Smooths noisy observations (t_i, y_i) of one curve by penalized least
 * squares on a Fourier basis: coefficients c minimize Σ (y_i - φ(t_i)ᵀc)² +
 * λ Σ_b w_b c_b², where w_b = (2πk)⁴ penalizes the roughness (the integrated
 * squared second derivative) of each basis function.
 */
export function smoothCurve(
  times: readonly number[],
  values: readonly number[],
  size: number,
  lambda: number,
): Vector {
  const a: Matrix = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const rhs = new Array<number>(size).fill(0);
  times.forEach((t, i) => {
    const phi = fourierBasis(t, size);
    phi.forEach((pa, r) => {
      rhs[r] = (rhs[r] ?? 0) + pa * (values[i] ?? 0);
      phi.forEach((pb, c) => {
        const row = a[r];
        if (row) row[c] = (row[c] ?? 0) + pa * pb;
      });
    });
  });
  for (let b = 0; b < size; b += 1) {
    const k = Math.ceil(b / 2);
    const row = a[b];
    if (row) row[b] = (row[b] ?? 0) + lambda * (2 * Math.PI * k) ** 4;
  }
  return solve(a, rhs) ?? new Array<number>(size).fill(0);
}

/** Evaluates a Fourier expansion with coefficients c at time t. */
export function evaluateCurve(coefficients: Vector, t: number): number {
  return fourierBasis(t, coefficients.length).reduce(
    (sum, value, b) => sum + value * (coefficients[b] ?? 0),
    0,
  );
}

export interface FunctionalPca {
  mean: Vector;
  /** Eigenvalues: variance of the curves along each eigenfunction. */
  values: number[];
  /** Eigenfunctions on the grid (one column per component), with unit L² norm. */
  functions: Matrix;
  explained: number[];
}

/**
 * Functional PCA on curves evaluated on a common equally spaced grid of
 * [0, 1]. The covariance operator is discretized with quadrature weight
 * h = 1/(m - 1), so the eigenvalues approximate those of the operator and the
 * eigenfunctions are scaled to ∫ ξ(t)² dt = 1.
 */
export function functionalPca(curves: readonly Vector[]): FunctionalPca {
  const m = curves[0]?.length ?? 0;
  const n = curves.length;
  const h = 1 / Math.max(1, m - 1);
  const mean = Array.from(
    { length: m },
    (_, j) => curves.reduce((sum, c) => sum + (c[j] ?? 0), 0) / n,
  );
  const cov: Matrix = Array.from({ length: m }, (_, j) =>
    Array.from(
      { length: m },
      (_, l) =>
        (curves.reduce(
          (sum, c) => sum + ((c[j] ?? 0) - (mean[j] ?? 0)) * ((c[l] ?? 0) - (mean[l] ?? 0)),
          0,
        ) /
          (n - 1)) *
        h,
    ),
  );
  const { values, vectors } = eigenSymmetric(cov);
  const functions = vectors.map((row) => row.map((value) => value / Math.sqrt(h)));
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  return {
    mean,
    values,
    functions,
    explained: values.map((value) => (total > 0 ? Math.max(0, value) / total : 0)),
  };
}
