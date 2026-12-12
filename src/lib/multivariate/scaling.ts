import { eigenSymmetric, type Matrix } from '../linalg/index.ts';

/** Euclidean distance matrix of the rows of a data matrix. */
export function distanceMatrix(points: readonly (readonly number[])[]): Matrix {
  return points.map((a) =>
    points.map((b) => Math.sqrt(a.reduce((sum, value, j) => sum + (value - (b[j] ?? 0)) ** 2, 0))),
  );
}

export interface ClassicalScaling {
  /** Coordinates in k dimensions, one row per object. */
  coordinates: Matrix;
  /** Eigenvalues of the double-centered matrix B, in decreasing order. */
  eigenvalues: number[];
}

/**
 * Classical (Torgerson) multidimensional scaling. From the squared distances
 * D², the double-centered matrix B = -1/2 J D² J (J = I - 11ᵀ/n) is the Gram
 * matrix of centered coordinates when the distances are Euclidean; its k
 * leading eigenpairs give X = V_k Λ_k^{1/2}. Negative eigenvalues signal
 * distances that no Euclidean configuration reproduces exactly.
 */
export function classicalScaling(d: Matrix, k: number): ClassicalScaling {
  const n = d.length;
  const squared = d.map((row) => row.map((value) => value * value));
  const rowMeans = squared.map((row) => row.reduce((a, b) => a + b, 0) / n);
  const grand = rowMeans.reduce((a, b) => a + b, 0) / n;
  const b = squared.map((row, i) =>
    row.map((value, j) => -0.5 * (value - (rowMeans[i] ?? 0) - (rowMeans[j] ?? 0) + grand)),
  );
  const { values, vectors } = eigenSymmetric(b);
  const coordinates = Array.from({ length: n }, (_, i) =>
    Array.from(
      { length: k },
      (_, c) => (vectors[i]?.[c] ?? 0) * Math.sqrt(Math.max(0, values[c] ?? 0)),
    ),
  );
  for (let c = 0; c < k; c += 1) {
    if ((coordinates[0]?.[c] ?? 0) < 0) for (const row of coordinates) row[c] = -(row[c] ?? 0);
  }
  return { coordinates, eigenvalues: values };
}

/**
 * Pool adjacent violators: the nondecreasing sequence closest in least
 * squares to `values` (taken in the given order).
 */
export function isotonicRegression(values: readonly number[]): number[] {
  const blocks: { sum: number; count: number }[] = [];
  for (const value of values) {
    blocks.push({ sum: value, count: 1 });
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1];
      const previous = blocks[blocks.length - 2];
      if (!last || !previous || previous.sum / previous.count <= last.sum / last.count) break;
      previous.sum += last.sum;
      previous.count += last.count;
      blocks.pop();
    }
  }
  return blocks.flatMap((block) =>
    Array.from({ length: block.count }, () => block.sum / block.count),
  );
}

/**
 * Kruskal's stress-1 of a configuration against target disparities:
 * sqrt(Σ (d_ij - d̂_ij)² / Σ d_ij²) over pairs i < j.
 */
export function kruskalStress(configuration: Matrix, disparities: Matrix): number {
  const d = distanceMatrix(configuration);
  let residual = 0;
  let total = 0;
  for (let i = 0; i < d.length; i += 1) {
    for (let j = i + 1; j < d.length; j += 1) {
      const dij = d[i]?.[j] ?? 0;
      residual += (dij - (disparities[i]?.[j] ?? 0)) ** 2;
      total += dij * dij;
    }
  }
  return total > 0 ? Math.sqrt(residual / total) : 0;
}

export interface NonMetricStep {
  configuration: Matrix;
  disparities: Matrix;
  stress: number;
}

/**
 * One iteration of non-metric MDS. Disparities are the monotone regression of
 * the current distances on the order of the original dissimilarities, so only
 * the ranks of the dissimilarities matter; then the Guttman transform
 * (SMACOF) moves the configuration toward those disparities.
 */
export function nonMetricStep(configuration: Matrix, dissimilarities: Matrix): NonMetricStep {
  const n = configuration.length;
  const d = distanceMatrix(configuration);
  const pairs: { i: number; j: number; delta: number }[] = [];
  for (let i = 0; i < n; i += 1)
    for (let j = i + 1; j < n; j += 1) pairs.push({ i, j, delta: dissimilarities[i]?.[j] ?? 0 });
  pairs.sort((a, b) => a.delta - b.delta);
  const fitted = isotonicRegression(pairs.map(({ i, j }) => d[i]?.[j] ?? 0));
  // Rescale the disparities so their sum of squares matches the pair count, which fixes the scale.
  const norm = Math.sqrt(fitted.reduce((s, v) => s + v * v, 0) / pairs.length) || 1;
  const disparities: Matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  pairs.forEach(({ i, j }, index) => {
    const value = (fitted[index] ?? 0) / norm;
    const rowI = disparities[i];
    const rowJ = disparities[j];
    if (rowI) rowI[j] = value;
    if (rowJ) rowJ[i] = value;
  });
  const dims = configuration[0]?.length ?? 0;
  const next = configuration.map((xi, i) =>
    Array.from({ length: dims }, (_, c) => {
      let total = 0;
      for (let j = 0; j < n; j += 1) {
        if (j === i) continue;
        const dij = d[i]?.[j] ?? 0;
        const ratio = dij > 1e-12 ? (disparities[i]?.[j] ?? 0) / dij : 0;
        total += ratio * ((xi[c] ?? 0) - (configuration[j]?.[c] ?? 0));
      }
      return total / n;
    }),
  );
  return { configuration: next, disparities, stress: kruskalStress(next, disparities) };
}
