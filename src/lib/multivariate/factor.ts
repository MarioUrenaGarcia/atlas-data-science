import { eigenSymmetric, inverse, multiply, transpose, type Matrix } from '../linalg/index.ts';

export interface FactorModel {
  /** p × k loading matrix Λ. */
  loadings: Matrix;
  /** Communality of each variable: the share of its variance explained by the factors. */
  communalities: number[];
  /** Specific (unique) variance of each variable, ψ_j = 1 - h_j² for a correlation matrix. */
  uniquenesses: number[];
  iterations: number;
}

/**
 * Factor analysis by iterated principal axis factoring on a correlation
 * matrix R. The diagonal of R is replaced by the current communalities, the
 * k leading eigenpairs of that reduced matrix give Λ = V_k D_k^{1/2}, and the
 * communalities are recomputed as the row sums of squares of Λ until they
 * stop changing. The starting communalities are the squared multiple
 * correlations 1 - 1 / (R^{-1})_jj.
 */
export function principalAxisFactoring(
  r: Matrix,
  k: number,
  maxIterations = 500,
  tolerance = 1e-8,
): FactorModel {
  const p = r.length;
  const inv = inverse(r);
  let h2 = r.map((_, j) => {
    const value = inv ? 1 - 1 / (inv[j]?.[j] ?? 1) : 0.5;
    return Math.min(0.999, Math.max(0.001, value));
  });
  let loadings: Matrix = [];
  let iterations = 0;
  for (; iterations < maxIterations; iterations += 1) {
    const reduced = r.map((row, j) => row.map((value, l) => (j === l ? (h2[j] ?? 0) : value)));
    const { values, vectors } = eigenSymmetric(reduced);
    loadings = Array.from({ length: p }, (_, j) =>
      Array.from(
        { length: k },
        (_, f) => (vectors[j]?.[f] ?? 0) * Math.sqrt(Math.max(0, values[f] ?? 0)),
      ),
    );
    const next = loadings.map((row) =>
      Math.min(
        0.999,
        row.reduce((sum, value) => sum + value * value, 0),
      ),
    );
    const change = next.reduce((max, value, j) => Math.max(max, Math.abs(value - (h2[j] ?? 0))), 0);
    h2 = next;
    if (change < tolerance) break;
  }
  loadings = loadings.map((row) => row.slice());
  // Fix each factor's sign so its loadings add up to a positive number.
  for (let f = 0; f < k; f += 1) {
    const total = loadings.reduce((sum, row) => sum + (row[f] ?? 0), 0);
    if (total < 0) for (const row of loadings) row[f] = -(row[f] ?? 0);
  }
  const communalities = loadings.map((row) => row.reduce((sum, value) => sum + value * value, 0));
  return {
    loadings,
    communalities,
    uniquenesses: communalities.map((h) => 1 - h),
    iterations: iterations + 1,
  };
}

/** Model-implied correlation matrix ΛΛᵀ + Ψ. */
export function impliedCorrelation(model: FactorModel): Matrix {
  const llt = multiply(model.loadings, transpose(model.loadings));
  return llt.map((row, j) =>
    row.map((value, l) => (j === l ? value + (model.uniquenesses[j] ?? 0) : value)),
  );
}

/** Varimax criterion: sum over factors of the variance of the squared loadings. */
export function varimaxCriterion(loadings: Matrix): number {
  const p = loadings.length;
  const k = loadings[0]?.length ?? 0;
  let total = 0;
  for (let f = 0; f < k; f += 1) {
    const squares = loadings.map((row) => (row[f] ?? 0) ** 2);
    const mean = squares.reduce((a, b) => a + b, 0) / p;
    total += squares.reduce((sum, value) => sum + (value - mean) ** 2, 0) / p;
  }
  return total;
}

export interface Rotation {
  loadings: Matrix;
  /** k × k rotation matrix T, so that rotated = loadings T. */
  rotation: Matrix;
  /** Correlations between the factors: the identity for orthogonal rotations. */
  factorCorrelation: Matrix;
}

/**
 * Varimax rotation by pairwise planar rotations (Kaiser's algorithm): for
 * each pair of factors the angle that maximizes the variance of the squared
 * loadings has a closed form, and the sweeps repeat until no angle is
 * appreciable. The rotation is orthogonal, so communalities do not change.
 */
export function varimax(loadings: Matrix, maxSweeps = 100, tolerance = 1e-10): Rotation {
  const p = loadings.length;
  const k = loadings[0]?.length ?? 0;
  const a = loadings.map((row) => row.slice());
  const t: Matrix = Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)),
  );
  for (let sweep = 0; sweep < maxSweeps; sweep += 1) {
    let largest = 0;
    for (let i = 0; i < k - 1; i += 1) {
      for (let j = i + 1; j < k; j += 1) {
        let sumU = 0;
        let sumV = 0;
        let sumUU = 0;
        let sumUV = 0;
        for (let r = 0; r < p; r += 1) {
          const x = a[r]?.[i] ?? 0;
          const y = a[r]?.[j] ?? 0;
          const u = x * x - y * y;
          const v = 2 * x * y;
          sumU += u;
          sumV += v;
          sumUU += u * u - v * v;
          sumUV += 2 * u * v;
        }
        const numerator = sumUV - (2 * sumU * sumV) / p;
        const denominator = sumUU - (sumU * sumU - sumV * sumV) / p;
        const phi = Math.atan2(numerator, denominator) / 4;
        largest = Math.max(largest, Math.abs(phi));
        const c = Math.cos(phi);
        const s = Math.sin(phi);
        for (const row of a) {
          const x = row[i] ?? 0;
          const y = row[j] ?? 0;
          row[i] = c * x + s * y;
          row[j] = -s * x + c * y;
        }
        for (const row of t) {
          const x = row[i] ?? 0;
          const y = row[j] ?? 0;
          row[i] = c * x + s * y;
          row[j] = -s * x + c * y;
        }
      }
    }
    if (largest < tolerance) break;
  }
  return {
    loadings: a,
    rotation: t,
    factorCorrelation: t.map((_, i) => t.map((__, j) => (i === j ? 1 : 0))),
  };
}

/**
 * Promax oblique rotation: start from varimax, build a target by raising each
 * loading to the power κ while keeping its sign, fit the least squares
 * transformation toward that target and rescale it so the factors have unit
 * variance. The result lets factors correlate, with correlations Φ = (TᵀT)^{-1}.
 */
export function promax(loadings: Matrix, kappa = 4): Rotation {
  const v = varimax(loadings);
  const target = v.loadings.map((row) =>
    row.map((value) => Math.sign(value) * Math.abs(value) ** kappa),
  );
  const vt = transpose(v.loadings);
  const inv = inverse(multiply(vt, v.loadings));
  if (!inv) return v;
  const u = multiply(multiply(inv, vt), target);
  const utuInv = inverse(multiply(transpose(u), u));
  if (!utuInv) return v;
  const d = utuInv.map((row, i) => Math.sqrt(Math.max(0, row[i] ?? 0)));
  const scaled = u.map((row) => row.map((value, j) => value * (d[j] ?? 1)));
  const rotated = multiply(v.loadings, scaled);
  const phiInv = multiply(transpose(scaled), scaled);
  const phi = inverse(phiInv) ?? phiInv;
  return { loadings: rotated, rotation: multiply(v.rotation, scaled), factorCorrelation: phi };
}
