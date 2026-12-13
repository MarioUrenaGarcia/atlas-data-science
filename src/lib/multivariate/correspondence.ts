import { svd, type Matrix } from '../linalg/index.ts';

export interface CorrespondenceResult {
  /** Row and column masses: marginal proportions of the table. */
  rowMasses: number[];
  columnMasses: number[];
  /** Principal inertias λ_k = d_k² of each dimension; their sum is the total inertia χ² / n. */
  inertias: number[];
  totalInertia: number;
  /** Chi-square statistic of independence, n times the total inertia. */
  chiSquare: number;
  /** Principal coordinates of rows and columns (dimension k is column k). */
  rowCoordinates: Matrix;
  columnCoordinates: Matrix;
}

/**
 * Simple correspondence analysis of a contingency table N. With P = N / n,
 * masses r and c, the matrix of standardized residuals
 * S = D_r^{-1/2} (P - r cᵀ) D_c^{-1/2} is decomposed as S = U D Vᵀ. Principal
 * coordinates are F = D_r^{-1/2} U D for rows and G = D_c^{-1/2} V D for
 * columns, and the squared singular values are the principal inertias.
 */
export function correspondenceAnalysis(table: Matrix): CorrespondenceResult {
  const n = table.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0);
  const p = table.map((row) => row.map((value) => value / n));
  const rowMasses = p.map((row) => row.reduce((a, b) => a + b, 0));
  const columnMasses = (p[0] ?? []).map((_, j) => p.reduce((sum, row) => sum + (row[j] ?? 0), 0));
  const s = p.map((row, i) =>
    row.map((value, j) => {
      const expected = (rowMasses[i] ?? 0) * (columnMasses[j] ?? 0);
      return expected > 0 ? (value - expected) / Math.sqrt(expected) : 0;
    }),
  );
  const totalInertia = s.reduce((sum, row) => sum + row.reduce((a, v) => a + v * v, 0), 0);
  const decomposition = svd(s);
  const dims = Math.max(0, Math.min(rowMasses.length, columnMasses.length) - 1);
  const singular = decomposition.singularValues.slice(0, dims);
  const rowCoordinates = decomposition.u.map((row, i) =>
    singular.map((d, k) => ((row[k] ?? 0) * d) / Math.sqrt(rowMasses[i] ?? 1)),
  );
  const columnCoordinates = decomposition.v.map((row, j) =>
    singular.map((d, k) => ((row[k] ?? 0) * d) / Math.sqrt(columnMasses[j] ?? 1)),
  );
  // Fix signs so the first column coordinate of each dimension is positive.
  singular.forEach((_, k) => {
    if ((columnCoordinates[0]?.[k] ?? 0) < 0) {
      for (const row of columnCoordinates) row[k] = -(row[k] ?? 0);
      for (const row of rowCoordinates) row[k] = -(row[k] ?? 0);
    }
  });
  return {
    rowMasses,
    columnMasses,
    inertias: singular.map((d) => d * d),
    totalInertia,
    chiSquare: n * totalInertia,
    rowCoordinates,
    columnCoordinates,
  };
}

/**
 * Indicator (complete disjunctive) matrix of several categorical variables:
 * one column per category, with a 1 in the category each observation has.
 */
export function indicatorMatrix(
  answers: readonly (readonly number[])[],
  levels: readonly number[],
): Matrix {
  return answers.map((row) =>
    levels.flatMap((count, q) => Array.from({ length: count }, (_, c) => (row[q] === c ? 1 : 0))),
  );
}

/**
 * Multiple correspondence analysis: correspondence analysis of the indicator
 * matrix. Its raw inertias understate how much structure each dimension
 * captures; Benzécri's correction keeps only eigenvalues above 1/Q and
 * rescales them, where Q is the number of variables.
 */
export function multipleCorrespondence(
  answers: readonly (readonly number[])[],
  levels: readonly number[],
): CorrespondenceResult & { adjustedInertias: number[] } {
  const result = correspondenceAnalysis(indicatorMatrix(answers, levels));
  const q = levels.length;
  const adjustedInertias = result.inertias.map((lambda) =>
    lambda > 1 / q ? ((q / (q - 1)) * (lambda - 1 / q)) ** 2 : 0,
  );
  return { ...result, adjustedInertias };
}
