import { eigenSymmetric, multiply, transpose, type Matrix, type Vector } from '../linalg/index.ts';
import type { Random } from '../random/index.ts';
import { centerData, covarianceMatrix, type DataMatrix } from './descriptive.ts';

/**
 * Whitening: centered data times E D^{-1/2} Eᵀ, with S = E D Eᵀ, so the
 * result has identity covariance. Returns the whitened data and the matrix.
 */
export function whiten(data: DataMatrix): { data: Matrix; matrix: Matrix } {
  const s = covarianceMatrix(data);
  const { values, vectors } = eigenSymmetric(s);
  const p = values.length;
  const matrix: Matrix = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) =>
      values.reduce(
        (sum, value, k) =>
          sum +
          ((vectors[i]?.[k] ?? 0) * (vectors[j]?.[k] ?? 0)) / Math.sqrt(Math.max(1e-12, value)),
        0,
      ),
    ),
  );
  return { data: multiply(centerData(data), matrix), matrix };
}

/** Excess kurtosis of a sample, E[z⁴]/E[z²]² - 3; 0 for a normal variable. */
export function excessKurtosis(values: readonly number[]): number {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  let m2 = 0;
  let m4 = 0;
  for (const v of values) {
    const d = v - mean;
    m2 += d * d;
    m4 += d ** 4;
  }
  m2 /= n;
  m4 /= n;
  return m2 > 0 ? m4 / (m2 * m2) - 3 : 0;
}

export interface FastIcaResult {
  /** Unmixing rows w_k in whitened space (each a unit vector). */
  unmixing: Matrix;
  /** Recovered sources, one column per component. */
  sources: Matrix;
  iterations: number;
}

/**
 * FastICA with the cubic nonlinearity and deflation. On whitened data z each
 * direction is replaced by E[z (wᵀz)³] - 3w, made orthogonal to the
 * directions already found and normalized; the fixed point maximizes the
 * absolute kurtosis of wᵀz, the most non-Gaussian projection. The sources are
 * recovered only up to order, sign and scale.
 */
export function fastIca(
  data: DataMatrix,
  components: number,
  random: Random,
  maxIterations = 200,
): FastIcaResult {
  const { data: z } = whiten(data);
  const p = z[0]?.length ?? 0;
  const n = z.length;
  const found: Vector[] = [];
  let iterations = 0;
  for (let c = 0; c < components; c += 1) {
    let w: Vector = Array.from({ length: p }, () => random.normal());
    const normalize = (v: Vector) => {
      const len = Math.hypot(...v);
      return v.map((x) => x / len);
    };
    const deflate = (v: Vector) => {
      let out = v;
      for (const f of found) {
        const dot = out.reduce((s, x, j) => s + x * (f[j] ?? 0), 0);
        out = out.map((x, j) => x - dot * (f[j] ?? 0));
      }
      return out;
    };
    w = normalize(deflate(w));
    for (let it = 0; it < maxIterations; it += 1) {
      iterations += 1;
      const next = new Array<number>(p).fill(0);
      for (const row of z) {
        const projection = row.reduce((s, x, j) => s + x * (w[j] ?? 0), 0);
        const cube = projection ** 3;
        row.forEach((x, j) => (next[j] = (next[j] ?? 0) + (x * cube) / n));
      }
      const updated = normalize(deflate(next.map((value, j) => value - 3 * (w[j] ?? 0))));
      const agreement = Math.abs(updated.reduce((s, x, j) => s + x * (w[j] ?? 0), 0));
      w = updated;
      if (1 - agreement < 1e-10) break;
    }
    found.push(w);
  }
  const sources = multiply(z, transpose(found));
  return { unmixing: found, sources, iterations };
}

export interface NmfResult {
  w: Matrix;
  h: Matrix;
  /** Squared Frobenius error ‖V - WH‖² after each iteration. */
  errors: number[];
}

/**
 * Non-negative matrix factorization V ≈ W H with W, H ≥ 0, by Lee and Seung's
 * multiplicative updates for the squared Frobenius error:
 * H is replaced by H ∘ (WᵀV) / (WᵀWH) and W by W ∘ (VHᵀ) / (WHHᵀ). Each update never
 * increases the error and keeps every entry non-negative.
 */
export function nmf(v: Matrix, rank: number, iterations: number, random: Random): NmfResult {
  const m = v.length;
  const n = v[0]?.length ?? 0;
  const eps = 1e-12;
  let w: Matrix = Array.from({ length: m }, () =>
    Array.from({ length: rank }, () => random.uniform(0.1, 1)),
  );
  let h: Matrix = Array.from({ length: rank }, () =>
    Array.from({ length: n }, () => random.uniform(0.1, 1)),
  );
  const errors: number[] = [];
  for (let it = 0; it < iterations; it += 1) {
    const wt = transpose(w);
    const numH = multiply(wt, v);
    const denH = multiply(multiply(wt, w), h);
    h = h.map((row, i) =>
      row.map((value, j) => (value * (numH[i]?.[j] ?? 0)) / ((denH[i]?.[j] ?? 0) + eps)),
    );
    const ht = transpose(h);
    const numW = multiply(v, ht);
    const denW = multiply(w, multiply(h, ht));
    w = w.map((row, i) =>
      row.map((value, j) => (value * (numW[i]?.[j] ?? 0)) / ((denW[i]?.[j] ?? 0) + eps)),
    );
    errors.push(frobeniusError(v, multiply(w, h)));
  }
  return { w, h, errors };
}

export function frobeniusError(a: Matrix, b: Matrix): number {
  return a.reduce(
    (sum, row, i) => sum + row.reduce((s, value, j) => s + (value - (b[i]?.[j] ?? 0)) ** 2, 0),
    0,
  );
}
