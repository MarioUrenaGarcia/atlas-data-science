import { eigenSymmetric, type Matrix } from '../linalg/index.ts';
import { covarianceMatrix, meanVector, type DataMatrix } from './descriptive.ts';

export interface ProbabilisticPca {
  /** p × q loading matrix W of the model x = W z + μ + ε. */
  w: Matrix;
  /** Isotropic noise variance σ². */
  noiseVariance: number;
  mean: number[];
  /** Model covariance W Wᵀ + σ² I. */
  covariance: Matrix;
}

/**
 * Maximum likelihood probabilistic PCA (Tipping and Bishop). With the
 * eigenvalues λ_1 ≥ ... ≥ λ_p of the divisor-n covariance, σ² is the mean of
 * the p - q discarded eigenvalues and W = U_q (Λ_q - σ² I)^{1/2}, up to a
 * rotation of the latent space. As σ² tends to 0 the model approaches ordinary PCA.
 */
export function probabilisticPca(data: DataMatrix, q: number): ProbabilisticPca {
  const s = covarianceMatrix(data, false);
  const p = s.length;
  const { values, vectors } = eigenSymmetric(s);
  const discarded = values.slice(q);
  const noiseVariance = discarded.length
    ? discarded.reduce((a, b) => a + b, 0) / discarded.length
    : 0;
  const w = Array.from({ length: p }, (_, j) =>
    Array.from(
      { length: q },
      (_, k) => (vectors[j]?.[k] ?? 0) * Math.sqrt(Math.max(0, (values[k] ?? 0) - noiseVariance)),
    ),
  );
  const covariance = Array.from({ length: p }, (_, j) =>
    Array.from(
      { length: p },
      (_, l) =>
        (w[j] ?? []).reduce((sum, value, k) => sum + value * (w[l]?.[k] ?? 0), 0) +
        (j === l ? noiseVariance : 0),
    ),
  );
  return { w, noiseVariance, mean: meanVector(data), covariance };
}

export function rbfKernel(a: readonly number[], b: readonly number[], gamma: number): number {
  return Math.exp(-gamma * a.reduce((sum, value, j) => sum + (value - (b[j] ?? 0)) ** 2, 0));
}

export interface KernelPca {
  /** Eigenvalues of the centered kernel matrix divided by n. */
  values: number[];
  /** Projections of the training points on the first components. */
  scores: Matrix;
}

/**
 * Kernel PCA with a Gaussian kernel k(x, y) = exp(-γ‖x - y‖²). The kernel
 * matrix is centered, K̃ = K - 1K - K1 + 1K1 with 1 the matrix of entries
 * 1/n, which centers the points in feature space; its eigenvectors α_k,
 * scaled so that λ_k ‖α_k‖² = 1 with λ_k = eigenvalue / n, give the scores
 * K̃ α_k, that is √(n λ_k) times the unit eigenvector.
 */
export function kernelPca(data: DataMatrix, gamma: number, components: number): KernelPca {
  const n = data.length;
  const k = data.map((a) => data.map((b) => rbfKernel(a, b, gamma)));
  const rowMeans = k.map((row) => row.reduce((s, v) => s + v, 0) / n);
  const grand = rowMeans.reduce((s, v) => s + v, 0) / n;
  const centered = k.map((row, i) =>
    row.map((value, j) => value - (rowMeans[i] ?? 0) - (rowMeans[j] ?? 0) + grand),
  );
  const { values, vectors } = eigenSymmetric(centered);
  const scores = Array.from({ length: n }, (_, i) =>
    Array.from(
      { length: components },
      (_, c) => (vectors[i]?.[c] ?? 0) * Math.sqrt(Math.max(0, values[c] ?? 0)),
    ),
  );
  return { values: values.slice(0, components).map((v) => v / n), scores };
}
