import {
  cholesky,
  eigenSymmetric,
  inverse,
  multiply,
  multiplyVector,
  transpose,
  type Matrix,
  type Vector,
} from '../linalg/index.ts';
import { covarianceMatrix, type DataMatrix } from './descriptive.ts';

export interface CanonicalResult {
  /** Canonical correlations ρ_1 ≥ ρ_2 ≥ ... */
  correlations: number[];
  /** Coefficient vectors a_k (columns) for the first set and b_k for the second. */
  a: Matrix;
  b: Matrix;
}

/**
 * Canonical correlation analysis of two sets of variables X (p columns) and
 * Y (q columns). With the sample covariance blocks S_xx, S_yy and S_xy, the
 * squared canonical correlations are the eigenvalues of
 * S_xx^{-1/2} S_xy S_yy^{-1} S_yx S_xx^{-1/2}; the coefficient vectors are
 * scaled so each canonical variable has variance 1.
 */
export function canonicalCorrelation(x: DataMatrix, y: DataMatrix): CanonicalResult {
  const p = x[0]?.length ?? 0;
  const joined = x.map((row, i) => [...row, ...(y[i] ?? [])]);
  const s = covarianceMatrix(joined);
  const block = (r0: number, r1: number, c0: number, c1: number) =>
    s.slice(r0, r1).map((row) => row.slice(c0, c1));
  const q = y[0]?.length ?? 0;
  const sxx = block(0, p, 0, p);
  const syy = block(p, p + q, p, p + q);
  const sxy = block(0, p, p, p + q);
  const syx = transpose(sxy);
  const lxx = cholesky(sxx);
  const syyInv = inverse(syy);
  if (!lxx || !syyInv) return { correlations: [], a: [], b: [] };
  const lxxInv = inverse(lxx);
  if (!lxxInv) return { correlations: [], a: [], b: [] };
  // With S_xx = L Lᵀ, M = L^{-1} S_xy S_yy^{-1} S_yx L^{-T} is symmetric and shares the eigenvalues.
  const m = multiply(multiply(multiply(multiply(lxxInv, sxy), syyInv), syx), transpose(lxxInv));
  const sym = m.map((row, i) => row.map((value, j) => (value + (m[j]?.[i] ?? 0)) / 2));
  const { values, vectors } = eigenSymmetric(sym);
  const count = Math.min(p, q);
  const correlations = values
    .slice(0, count)
    .map((value) => Math.sqrt(Math.min(1, Math.max(0, value))));
  const aColumns: Vector[] = [];
  const bColumns: Vector[] = [];
  for (let k = 0; k < count; k += 1) {
    const e = vectors.map((row) => row[k] ?? 0);
    let a = multiplyVector(transpose(lxxInv), e);
    const varA = a.reduce((sum, ai, i) => sum + ai * (multiplyVector(sxx, a)[i] ?? 0), 0);
    a = a.map((value) => value / Math.sqrt(varA));
    let b = multiplyVector(multiply(syyInv, syx), a);
    const sb = multiplyVector(syy, b);
    const varB = b.reduce((sum, bi, i) => sum + bi * (sb[i] ?? 0), 0);
    b = varB > 0 ? b.map((value) => value / Math.sqrt(varB)) : b;
    if ((a.reduce((sum, value) => sum + value, 0) ?? 0) < 0) {
      a = a.map((value) => -value);
      b = b.map((value) => -value);
    }
    aColumns.push(a);
    bColumns.push(b);
  }
  return { correlations, a: transpose(aColumns), b: transpose(bColumns) };
}

/**
 * Bartlett's test of H₀: the canonical correlations from k + 1 onward are
 * all 0. The statistic -(n - 1 - (p + q + 1) / 2) Σ_{j>k} log(1 - ρ_j²) is
 * approximately chi-square with (p - k)(q - k) degrees of freedom.
 */
export function bartlettStatistic(
  correlations: readonly number[],
  n: number,
  p: number,
  q: number,
  k: number,
): {
  statistic: number;
  df: number;
} {
  const tail = correlations.slice(k).reduce((sum, rho) => sum + Math.log(1 - rho * rho), 0);
  return { statistic: -(n - 1 - (p + q + 1) / 2) * tail, df: (p - k) * (q - k) };
}
