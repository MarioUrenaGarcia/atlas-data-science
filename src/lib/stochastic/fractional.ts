import type { Random } from '../random/index.ts';

/** Covariance of fractional Brownian motion: (s^{2H} + t^{2H} - |t - s|^{2H}) / 2. */
export function fbmCovariance(s: number, t: number, hurst: number): number {
  const h2 = 2 * hurst;
  return 0.5 * (Math.abs(s) ** h2 + Math.abs(t) ** h2 - Math.abs(t - s) ** h2);
}

/**
 * Autocovariance at lag k of fractional Gaussian noise, the unit-spaced
 * increments of fBm: (|k + 1|^{2H} - 2|k|^{2H} + |k - 1|^{2H}) / 2.
 */
export function fgnAutocovariance(k: number, hurst: number): number {
  const h2 = 2 * hurst;
  const a = Math.abs(k);
  return 0.5 * ((a + 1) ** h2 - 2 * a ** h2 + Math.abs(a - 1) ** h2);
}

/**
 * In-place iterative radix-2 FFT with the e^{-2 pi i jk / n} convention.
 * The length must be a power of two.
 */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i] ?? 0;
      re[i] = re[j] ?? 0;
      re[j] = tr;
      const ti = im[i] ?? 0;
      im[i] = im[j] ?? 0;
      im[j] = ti;
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = (-2 * Math.PI) / size;
    const wr = Math.cos(angle);
    const wi = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < size / 2; k += 1) {
        const a = start + k;
        const b = a + size / 2;
        const xr = (re[b] ?? 0) * cr - (im[b] ?? 0) * ci;
        const xi = (re[b] ?? 0) * ci + (im[b] ?? 0) * cr;
        re[b] = (re[a] ?? 0) - xr;
        im[b] = (im[a] ?? 0) - xi;
        re[a] = (re[a] ?? 0) + xr;
        im[a] = (im[a] ?? 0) + xi;
        const next = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = next;
      }
    }
  }
}

/**
 * Eigenvalues of the 2n x 2n circulant matrix that embeds the n x n Toeplitz
 * covariance of fractional Gaussian noise. They are non-negative for every
 * Hurst exponent in (0, 1), which makes the Davies-Harte method exact.
 */
export function circulantEigenvalues(n: number, hurst: number): Float64Array {
  const m = 2 * n;
  const re = new Float64Array(m);
  const im = new Float64Array(m);
  for (let k = 0; k <= n; k += 1) re[k] = fgnAutocovariance(k, hurst);
  for (let k = n + 1; k < m; k += 1) re[k] = fgnAutocovariance(m - k, hurst);
  fft(re, im);
  return re;
}

/**
 * Fractional Gaussian noise of length n (a power of two) with unit variance by
 * the Davies-Harte circulant embedding: an FFT of complex Gaussian weights
 * scaled by the square roots of the circulant eigenvalues has exactly the
 * required covariance, in O(n log n) instead of the O(n^3) of a Cholesky
 * factorization.
 */
export function daviesHarte(
  n: number,
  hurst: number,
  random: Random,
  eigenvalues?: Float64Array,
): Float64Array {
  const m = 2 * n;
  const lambda = eigenvalues ?? circulantEigenvalues(n, hurst);
  const re = new Float64Array(m);
  const im = new Float64Array(m);
  const scale = (k: number) => Math.sqrt(Math.max(0, lambda[k] ?? 0) / m);
  re[0] = scale(0) * random.normal();
  re[n] = scale(n) * random.normal();
  for (let k = 1; k < n; k += 1) {
    const a = random.normal() / Math.SQRT2;
    const b = random.normal() / Math.SQRT2;
    re[k] = scale(k) * a;
    im[k] = scale(k) * b;
    re[m - k] = scale(k) * a;
    im[m - k] = -scale(k) * b;
  }
  fft(re, im);
  return re.slice(0, n);
}

/**
 * Fractional Brownian motion on n steps (a power of two) over [0, horizon]:
 * cumulative sums of fractional Gaussian noise scaled by (horizon / n)^H, by
 * self-similarity.
 */
export function fbmPath(
  n: number,
  hurst: number,
  horizon: number,
  random: Random,
  eigenvalues?: Float64Array,
): Float64Array {
  const noise = daviesHarte(n, hurst, random, eigenvalues);
  const scale = (horizon / n) ** hurst;
  const path = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) path[i + 1] = (path[i] ?? 0) + scale * (noise[i] ?? 0);
  return path;
}

/** Lower-triangular Cholesky factor of a symmetric positive definite matrix given by rows. */
export function cholesky(matrix: readonly (readonly number[])[]): number[][] {
  const n = matrix.length;
  const l = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    const row = l[i] ?? [];
    for (let j = 0; j <= i; j += 1) {
      const other = l[j] ?? [];
      let sum = matrix[i]?.[j] ?? 0;
      for (let k = 0; k < j; k += 1) sum -= (row[k] ?? 0) * (other[k] ?? 0);
      row[j] = i === j ? Math.sqrt(Math.max(0, sum)) : sum / (other[j] || 1);
    }
  }
  return l;
}
