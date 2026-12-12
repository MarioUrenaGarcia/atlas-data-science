import { fisherF } from '../distributions/continuous.ts';
import {
  eigenSymmetric,
  inverse,
  multiplyVector,
  svd,
  transpose,
  type Matrix,
  type Vector,
} from '../linalg/index.ts';

/** Data matrix: one row per observation, one column per variable. */
export type DataMatrix = readonly (readonly number[])[];

function columns(data: DataMatrix): number {
  return data[0]?.length ?? 0;
}

/** Sample mean vector: the mean of each column. */
export function meanVector(data: DataMatrix): Vector {
  const p = columns(data);
  const sums = new Array<number>(p).fill(0);
  for (const row of data) row.forEach((value, j) => (sums[j] = (sums[j] ?? 0) + value));
  return sums.map((sum) => (data.length ? sum / data.length : 0));
}

/** Rows minus the mean vector. */
export function centerData(data: DataMatrix, mean: Vector = meanVector(data)): Matrix {
  return data.map((row) => row.map((value, j) => value - (mean[j] ?? 0)));
}

/**
 * Sample covariance matrix S = (1 / (n - 1)) Σ (x_i - x̄)(x_i - x̄)ᵀ. With
 * `unbiased` false the divisor is n, the maximum likelihood estimate under
 * normality.
 */
export function covarianceMatrix(data: DataMatrix, unbiased = true): Matrix {
  const n = data.length;
  const p = columns(data);
  const centered = centerData(data);
  const divisor = unbiased ? n - 1 : n;
  const s: Matrix = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (const row of centered) {
    for (let j = 0; j < p; j += 1) {
      for (let k = j; k < p; k += 1) {
        const rowJ = s[j];
        if (rowJ) rowJ[k] = (rowJ[k] ?? 0) + (row[j] ?? 0) * (row[k] ?? 0);
      }
    }
  }
  for (let j = 0; j < p; j += 1) {
    for (let k = j; k < p; k += 1) {
      const value = divisor > 0 ? (s[j]?.[k] ?? 0) / divisor : 0;
      const rowJ = s[j];
      const rowK = s[k];
      if (rowJ) rowJ[k] = value;
      if (rowK) rowK[j] = value;
    }
  }
  return s;
}

/** Correlation matrix R = D^{-1/2} S D^{-1/2}, with D the diagonal of S. */
export function correlationMatrix(data: DataMatrix): Matrix {
  const s = covarianceMatrix(data);
  const sd = s.map((row, j) => Math.sqrt(row[j] ?? 0));
  return s.map((row, j) => row.map((value, k) => value / ((sd[j] ?? 1) * (sd[k] ?? 1))));
}

/** Columns rescaled to mean 0 and sample standard deviation 1. */
export function standardizeData(data: DataMatrix): Matrix {
  const mean = meanVector(data);
  const s = covarianceMatrix(data);
  return data.map((row) =>
    row.map((value, j) => (value - (mean[j] ?? 0)) / Math.sqrt(s[j]?.[j] ?? 1)),
  );
}

/**
 * Squared Mahalanobis distance (x - μ)ᵀ Σ^{-1} (x - μ). Returns NaN when Σ
 * is singular.
 */
export function mahalanobisSquared(x: Vector, mu: Vector, sigma: Matrix): number {
  const inv = inverse(sigma);
  if (!inv) return Number.NaN;
  const d = x.map((value, j) => value - (mu[j] ?? 0));
  const projected = multiplyVector(inv, d);
  return d.reduce((total, value, j) => total + value * (projected[j] ?? 0), 0);
}

export interface HotellingResult {
  /** T² statistic. */
  t2: number;
  /** Equivalent F statistic and its degrees of freedom. */
  f: number;
  df1: number;
  df2: number;
  pValue: number;
}

/**
 * One-sample Hotelling T² test of H₀: μ = μ₀. T² = n (x̄ - μ₀)ᵀ S^{-1} (x̄ - μ₀),
 * and under multivariate normality (n - p) / (p (n - 1)) T² follows an F
 * distribution with p and n - p degrees of freedom.
 */
export function hotellingOneSample(data: DataMatrix, mu0: Vector): HotellingResult {
  const n = data.length;
  const p = columns(data);
  const t2 = n * mahalanobisSquared(meanVector(data), mu0, covarianceMatrix(data));
  const df1 = p;
  const df2 = n - p;
  const f = (df2 / (p * (n - 1))) * t2;
  const pValue = df2 > 0 ? 1 - fisherF(df1, df2).cdf(f) : Number.NaN;
  return { t2, f, df1, df2, pValue };
}

/**
 * Two-sample Hotelling T² test of equal mean vectors with a pooled
 * covariance: T² = (n₁ n₂ / (n₁ + n₂)) (x̄₁ - x̄₂)ᵀ S_p^{-1} (x̄₁ - x̄₂), and
 * (n₁ + n₂ - p - 1) / (p (n₁ + n₂ - 2)) T² follows F(p, n₁ + n₂ - p - 1).
 */
export function hotellingTwoSample(a: DataMatrix, b: DataMatrix): HotellingResult {
  const n1 = a.length;
  const n2 = b.length;
  const p = columns(a);
  const s1 = covarianceMatrix(a);
  const s2 = covarianceMatrix(b);
  const pooled = s1.map((row, j) =>
    row.map((value, k) => ((n1 - 1) * value + (n2 - 1) * (s2[j]?.[k] ?? 0)) / (n1 + n2 - 2)),
  );
  const t2 = ((n1 * n2) / (n1 + n2)) * mahalanobisSquared(meanVector(a), meanVector(b), pooled);
  const df1 = p;
  const df2 = n1 + n2 - p - 1;
  const f = (df2 / (p * (n1 + n2 - 2))) * t2;
  const pValue = df2 > 0 ? 1 - fisherF(df1, df2).cdf(f) : Number.NaN;
  return { t2, f, df1, df2, pValue };
}

export interface PcaResult {
  mean: Vector;
  /** Scale used for each variable: 1 for covariance PCA, the standard deviation for correlation PCA. */
  scale: Vector;
  /** Variances of the components, in decreasing order. */
  variances: number[];
  /** Fraction of the total variance explained by each component and cumulatively. */
  explained: number[];
  cumulative: number[];
  /** Unit eigenvectors as columns: column k holds the coefficients of component k. */
  vectors: Matrix;
  /** Loadings: vectors scaled by the square root of their variance; with standardized data they are correlations. */
  loadings: Matrix;
  /** Coordinates of each observation on the components. */
  scores: Matrix;
}

/**
 * Principal component analysis by the eigen decomposition of the sample
 * covariance matrix, or of the correlation matrix when `standardize` is true.
 * Each eigenvector's sign is fixed so its largest coefficient in absolute
 * value is positive, which keeps the picture stable across recomputations.
 */
export function pca(data: DataMatrix, standardize = false): PcaResult {
  const mean = meanVector(data);
  const s = covarianceMatrix(data);
  const scale = s.map((row, j) => (standardize ? Math.sqrt(row[j] ?? 1) : 1));
  const prepared = data.map((row) =>
    row.map((value, j) => (value - (mean[j] ?? 0)) / (scale[j] ?? 1)),
  );
  const matrix = standardize ? correlationMatrix(data) : s;
  const { values, vectors } = eigenSymmetric(matrix);
  const p = values.length;
  const fixed = transpose(vectors).map((column) => {
    let largest = 0;
    for (const value of column) if (Math.abs(value) > Math.abs(largest)) largest = value;
    return largest < 0 ? column.map((value) => -value) : column;
  });
  const variances = values.map((value) => Math.max(0, value));
  const total = variances.reduce((sum, value) => sum + value, 0);
  const explained = variances.map((value) => (total > 0 ? value / total : 0));
  const cumulative = explained.map((_, k) => explained.slice(0, k + 1).reduce((a, b) => a + b, 0));
  const vectorsColumns = transpose(fixed);
  const loadings = vectorsColumns.map((row) =>
    row.map((value, k) => value * Math.sqrt(variances[k] ?? 0)),
  );
  const scores = prepared.map((row) =>
    Array.from({ length: p }, (_, k) =>
      row.reduce((sum, value, j) => sum + value * (fixed[k]?.[j] ?? 0), 0),
    ),
  );
  return {
    mean,
    scale,
    variances,
    explained,
    cumulative,
    vectors: vectorsColumns,
    loadings,
    scores,
  };
}

export interface PcaSvdResult {
  singularValues: number[];
  /** Component variances d_k² / (n - 1). */
  variances: number[];
  /** Right singular vectors as columns: the principal directions. */
  vectors: Matrix;
  /** Scores U D: the same as the centered data times the principal directions. */
  scores: Matrix;
}

/**
 * PCA through the singular value decomposition of the centered data matrix
 * X_c = U D Vᵀ: the columns of V are the principal directions, the scores are
 * U D, and the component variances are d_k² / (n - 1).
 */
export function pcaSvd(data: DataMatrix): PcaSvdResult {
  const n = data.length;
  const centered = centerData(data);
  const { u, singularValues, v } = svd(centered);
  const vColumns = transpose(v);
  const signs = vColumns.map((column) => {
    let largest = 0;
    for (const value of column) if (Math.abs(value) > Math.abs(largest)) largest = value;
    return largest < 0 ? -1 : 1;
  });
  const vectors = v.map((row) => row.map((value, k) => value * (signs[k] ?? 1)));
  const scores = u.map((row) =>
    row.map((value, k) => value * (singularValues[k] ?? 0) * (signs[k] ?? 1)),
  );
  return {
    singularValues,
    variances: singularValues.map((d) => (n > 1 ? (d * d) / (n - 1) : 0)),
    vectors,
    scores,
  };
}
