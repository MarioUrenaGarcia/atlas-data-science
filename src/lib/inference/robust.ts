import { mean, median, medianAbsoluteDeviation, sum } from '../stats/index.ts';

export type LossId = 'cuadratica' | 'absoluta' | 'huber' | 'tukey';

/** Consistency factor that turns the median absolute deviation into a normal standard deviation. */
export const MAD_TO_SD = 1.4826;

/** Default tuning constants with 95 % efficiency under the normal model. */
export const DEFAULT_TUNING: Record<LossId, number> = {
  cuadratica: 1,
  absoluta: 1,
  huber: 1.345,
  tukey: 4.685,
};

/** Loss rho(u) of a standardized residual u. */
export function rho(loss: LossId, u: number, k: number): number {
  const a = Math.abs(u);
  switch (loss) {
    case 'cuadratica':
      return (u * u) / 2;
    case 'absoluta':
      return a;
    case 'huber':
      return a <= k ? (u * u) / 2 : k * a - (k * k) / 2;
    case 'tukey':
      return a <= k ? ((k * k) / 6) * (1 - (1 - (u / k) ** 2) ** 3) : (k * k) / 6;
  }
}

/** Influence function psi(u) = rho'(u). */
export function psi(loss: LossId, u: number, k: number): number {
  switch (loss) {
    case 'cuadratica':
      return u;
    case 'absoluta':
      return Math.sign(u);
    case 'huber':
      return Math.max(-k, Math.min(k, u));
    case 'tukey':
      return Math.abs(u) <= k ? u * (1 - (u / k) ** 2) ** 2 : 0;
  }
}

/** Robust scale: the normalized median absolute deviation, never zero. */
export function robustScale(data: readonly number[]): number {
  const s = MAD_TO_SD * medianAbsoluteDeviation(data);
  return s > 0 ? s : 1;
}

/** Objective sum of rho((x_i - m) / s) for a location m. */
export function mObjective(
  data: readonly number[],
  m: number,
  loss: LossId,
  k: number,
  scale: number,
): number {
  return sum(data.map((x) => rho(loss, (x - m) / scale, k)));
}

const MAX_ITERATIONS = 200;
const TOLERANCE = 1e-10;

/**
 * Location M-estimate by iteratively reweighted averages, starting at the
 * median with the scale fixed at the normalized median absolute deviation.
 * The squared loss returns the mean and the absolute loss the median.
 */
export function mEstimateLocation(
  data: readonly number[],
  loss: LossId,
  k: number = DEFAULT_TUNING[loss],
  scale: number = robustScale(data),
): number {
  if (loss === 'cuadratica') return mean(data);
  if (loss === 'absoluta') return median(data);
  let m = median(data);
  for (let it = 0; it < MAX_ITERATIONS; it += 1) {
    const weights = data.map((x) => {
      const u = (x - m) / scale;
      return u === 0 ? 1 : psi(loss, u, k) / u;
    });
    const total = sum(weights);
    if (total <= 0) break;
    const next = sum(data.map((x, i) => (weights[i] ?? 0) * x)) / total;
    if (Math.abs(next - m) < TOLERANCE) return next;
    m = next;
  }
  return m;
}

/** Profile log-likelihood of a normal mean, maximizing over the variance. */
export function normalProfileLogLikelihood(data: readonly number[], mu: number): number {
  const n = data.length;
  const s2 = sum(data.map((x) => (x - mu) ** 2)) / n;
  return (-n / 2) * Math.log(s2) - n / 2;
}

/** Full normal log-likelihood in (mu, sigma), without the constant. */
export function normalLogLikelihood2(data: readonly number[], mu: number, sigma: number): number {
  const n = data.length;
  return -n * Math.log(sigma) - sum(data.map((x) => (x - mu) ** 2)) / (2 * sigma * sigma);
}

/** Pearson estimate of the dispersion of counts whose variance is phi times the mean. */
export function pearsonDispersion(counts: readonly number[]): number {
  const m = mean(counts);
  if (m <= 0 || counts.length < 2) return 1;
  return sum(counts.map((x) => (x - m) ** 2 / m)) / (counts.length - 1);
}

/**
 * Moment conditions of a Poisson mean: E[X] = lambda and
 * E[X^2] = lambda + lambda^2, averaged over the sample.
 */
export function poissonMoments(data: readonly number[], lambda: number): [number, number] {
  return [mean(data) - lambda, mean(data.map((x) => x * x)) - lambda - lambda * lambda];
}

/** GMM objective g' W g for the two Poisson moment conditions. */
export function gmmObjective(
  data: readonly number[],
  lambda: number,
  w: readonly [number, number, number, number],
): number {
  const [g1, g2] = poissonMoments(data, lambda);
  return g1 * (w[0] * g1 + w[1] * g2) + g2 * (w[2] * g1 + w[3] * g2);
}

/**
 * Optimal GMM weight: the inverse covariance of the per-observation moment
 * functions evaluated at a first-step estimate.
 */
export function optimalWeight(
  data: readonly number[],
  lambda: number,
): [number, number, number, number] {
  const a = data.map((x) => x - lambda);
  const b = data.map((x) => x * x - lambda - lambda * lambda);
  const ma = mean(a);
  const mb = mean(b);
  const saa = mean(a.map((v) => (v - ma) ** 2));
  const sbb = mean(b.map((v) => (v - mb) ** 2));
  const sab = mean(a.map((v, i) => (v - ma) * ((b[i] ?? 0) - mb)));
  const det = saa * sbb - sab * sab;
  if (det <= 0) return [1, 0, 0, 1];
  return [sbb / det, -sab / det, -sab / det, saa / det];
}

/** Minimizer of a one-dimensional function on a grid, refined by golden section. */
export function minimize1d(f: (v: number) => number, lo: number, hi: number, points = 400): number {
  let best = lo;
  let bestValue = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= points; i += 1) {
    const v = lo + ((hi - lo) * i) / points;
    const value = f(v);
    if (value < bestValue) {
      bestValue = value;
      best = v;
    }
  }
  const step = (hi - lo) / points;
  let a = Math.max(lo, best - step);
  let b = Math.min(hi, best + step);
  const ratio = (Math.sqrt(5) - 1) / 2;
  for (let it = 0; it < 60; it += 1) {
    const c = b - ratio * (b - a);
    const d = a + ratio * (b - a);
    if (f(c) < f(d)) b = d;
    else a = c;
  }
  return (a + b) / 2;
}
