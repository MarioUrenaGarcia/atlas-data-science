import { inverse, multiply, multiplyVector, transpose } from '../linalg/index.ts';
import { difference } from './basics.ts';

export interface OlsFit {
  coefficients: number[];
  standardErrors: number[];
  residuals: number[];
  /** Residual variance with n - k degrees of freedom. */
  sigma2: number;
}

/** Ordinary least squares with classical standard errors; null when the design is singular. */
export function ols(design: readonly (readonly number[])[], y: readonly number[]): OlsFit | null {
  const x = design.map((r) => [...r]);
  const xt = transpose(x);
  const xtxInv = inverse(multiply(xt, x));
  if (!xtxInv) return null;
  const coefficients = multiplyVector(xtxInv, multiplyVector(xt, [...y]));
  const residuals = y.map(
    (v, i) => v - (x[i] ?? []).reduce((a, c, j) => a + c * (coefficients[j] ?? 0), 0),
  );
  const n = y.length;
  const k = coefficients.length;
  const sigma2 = residuals.reduce((a, r) => a + r * r, 0) / Math.max(1, n - k);
  const standardErrors = coefficients.map((_, j) => Math.sqrt(sigma2 * (xtxInv[j]?.[j] ?? 0)));
  return { coefficients, standardErrors, residuals, sigma2 };
}

/** Deterministic terms of the test regression: none, constant, or constant and linear trend. */
export type Deterministic = 'n' | 'c' | 'ct';

type Coefficients = [number, number, number, number];

export interface CriticalValues {
  '1%': number;
  '5%': number;
  '10%': number;
}

/**
 * Finite-sample critical values of the Dickey-Fuller tau statistic from the
 * MacKinnon (2010) response surfaces, c = b0 + b1/T + b2/T^2 + b3/T^3.
 */
export function dickeyFullerCriticalValues(
  type: Deterministic,
  sampleSize: number,
): CriticalValues {
  const table: Record<Deterministic, [Coefficients, Coefficients, Coefficients]> = {
    n: [
      [-2.56574, -2.2358, -3.627, 0],
      [-1.941, -0.2686, -3.365, 31.223],
      [-1.61682, 0.2656, -2.714, 25.364],
    ],
    c: [
      [-3.43035, -6.5393, -16.786, -79.433],
      [-2.86154, -2.8903, -4.234, -40.04],
      [-2.56677, -1.5384, -2.809, 0],
    ],
    ct: [
      [-3.95877, -9.0531, -28.428, -134.155],
      [-3.41049, -4.3904, -9.036, -45.374],
      [-3.12705, -2.5856, -3.925, -22.38],
    ],
  };
  const t = sampleSize;
  const value = ([b0, b1, b2, b3]: Coefficients) => b0 + b1 / t + b2 / t ** 2 + b3 / t ** 3;
  const [one, five, ten] = table[type];
  return { '1%': value(one), '5%': value(five), '10%': value(ten) };
}

export interface UnitRootResult {
  statistic: number;
  criticalValues: CriticalValues;
  /** Effective number of observations in the test regression. */
  observations: number;
  lags: number;
  /** Estimated coefficient of the lagged level (gamma); zero under a unit root. */
  gamma: number;
}

function deterministicColumns(type: Deterministic, t: number): number[] {
  if (type === 'n') return [];
  if (type === 'c') return [1];
  return [1, t];
}

/**
 * Augmented Dickey-Fuller test: regresses the first difference on the
 * lagged level, the deterministic terms and p lagged differences, and
 * returns the t statistic of the lagged level. A unit root is rejected when
 * the statistic is below the critical value.
 */
export function adfTest(
  series: readonly number[],
  lags: number,
  type: Deterministic = 'c',
): UnitRootResult {
  const dy = difference(series);
  const rows: number[][] = [];
  const y: number[] = [];
  for (let t = lags; t < dy.length; t += 1) {
    const row = [...deterministicColumns(type, t + 1), series[t] ?? 0];
    for (let j = 1; j <= lags; j += 1) row.push(dy[t - j] ?? 0);
    rows.push(row);
    y.push(dy[t] ?? 0);
  }
  const fit = ols(rows, y);
  const idx = deterministicColumns(type, 0).length;
  const gamma = fit?.coefficients[idx] ?? NaN;
  const se = fit?.standardErrors[idx] ?? NaN;
  return {
    statistic: gamma / se,
    criticalValues: dickeyFullerCriticalValues(type, y.length),
    observations: y.length,
    lags,
    gamma,
  };
}

/** Default lag truncation used by KPSS and Phillips-Perron: floor(4 (T / 100)^(1/4)). */
export function defaultBandwidth(n: number): number {
  return Math.floor(4 * (n / 100) ** 0.25);
}

/** Newey-West long-run variance of residuals with a Bartlett kernel of l lags. */
export function longRunVariance(residuals: readonly number[], l: number): number {
  let s = autocovarianceRaw(residuals, 0);
  for (let j = 1; j <= l; j += 1) s += 2 * (1 - j / (l + 1)) * autocovarianceRaw(residuals, j);
  return s;
}

/** Autocovariance of residuals that already have mean zero (no recentering). */
function autocovarianceRaw(e: readonly number[], h: number): number {
  let s = 0;
  for (let t = h; t < e.length; t += 1) s += (e[t] ?? 0) * (e[t - h] ?? 0);
  return s / e.length;
}

export interface KpssResult {
  statistic: number;
  criticalValues: { '10%': number; '5%': number; '2.5%': number; '1%': number };
  lags: number;
}

/**
 * KPSS test of the null of stationarity around a level ('c') or a trend
 * ('ct'): partial sums of the residuals, scaled by the long-run variance.
 * Stationarity is rejected when the statistic exceeds the critical value.
 */
export function kpssTest(
  series: readonly number[],
  type: 'c' | 'ct' = 'c',
  lags?: number,
): KpssResult {
  const n = series.length;
  const l = lags ?? defaultBandwidth(n);
  const design = series.map((_, t) => (type === 'c' ? [1] : [1, t + 1]));
  const fit = ols(design, series);
  const e = fit?.residuals ?? [];
  let partial = 0;
  let sum = 0;
  for (const v of e) {
    partial += v;
    sum += partial * partial;
  }
  const statistic = sum / (n * n * longRunVariance(e, l));
  const criticalValues =
    type === 'c'
      ? { '10%': 0.347, '5%': 0.463, '2.5%': 0.574, '1%': 0.739 }
      : { '10%': 0.119, '5%': 0.146, '2.5%': 0.176, '1%': 0.216 };
  return { statistic, criticalValues, lags: l };
}

/**
 * Phillips-Perron Z_tau test: the Dickey-Fuller regression without lagged
 * differences, with the t statistic corrected nonparametrically for serial
 * correlation through the long-run variance of the residuals.
 */
export function phillipsPerronTest(
  series: readonly number[],
  type: Deterministic = 'c',
  lags?: number,
): UnitRootResult {
  const dy = difference(series);
  const rows = dy.map((_, t) => [...deterministicColumns(type, t + 1), series[t] ?? 0]);
  const fit = ols(rows, dy);
  const idx = deterministicColumns(type, 0).length;
  const gamma = fit?.coefficients[idx] ?? NaN;
  const se = fit?.standardErrors[idx] ?? NaN;
  const e = fit?.residuals ?? [];
  const t = e.length;
  const l = lags ?? defaultBandwidth(t);
  const gamma0 = autocovarianceRaw(e, 0);
  const lambda2 = longRunVariance(e, l);
  const s = Math.sqrt(fit?.sigma2 ?? NaN);
  const statistic =
    Math.sqrt(gamma0 / lambda2) * (gamma / se) -
    ((lambda2 - gamma0) / (2 * Math.sqrt(lambda2))) * ((t * se) / s);
  return {
    statistic,
    criticalValues: dickeyFullerCriticalValues(type, t),
    observations: t,
    lags: l,
    gamma,
  };
}
