import { fisherF, studentT } from '../distributions/continuous.ts';
import { inverse, multiply, multiplyVector, transpose, type Matrix, type Vector } from '../linalg/index.ts';

/** Two sided p value of a t statistic with `df` degrees of freedom. */
export function tPValue(t: number, df: number): number {
  if (!Number.isFinite(t)) return 0;
  return 2 * (1 - studentT(df).cdf(Math.abs(t)));
}

/** Upper p value of an F statistic. */
export function fPValue(f: number, df1: number, df2: number): number {
  if (!Number.isFinite(f)) return 0;
  return 1 - fisherF(df1, df2).cdf(Math.max(0, f));
}

export function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((s, v) => s + v, 0) / values.length;
}

/** Design matrix with a leading column of ones and one column per predictor. */
export function designMatrix(columns: readonly (readonly number[])[], intercept = true): Matrix {
  const n = columns[0]?.length ?? 0;
  return Array.from({ length: n }, (_, i) => [...(intercept ? [1] : []), ...columns.map((c) => c[i] ?? 0)]);
}

export interface LinearFit {
  coefficients: Vector;
  fitted: Vector;
  residuals: Vector;
  n: number;
  /** Number of estimated coefficients, the intercept included. */
  p: number;
  /** Residual sum of squares. */
  rss: number;
  /** Total sum of squares around the mean of y (around 0 without intercept). */
  tss: number;
  /** Explained sum of squares, tss - rss. */
  ess: number;
  r2: number;
  adjustedR2: number;
  /** Unbiased estimate of the error variance, rss / (n - p). */
  sigma2: number;
  df: number;
  /** (X^T X)^(-1), reused by standard errors, leverage and intervals. */
  xtxInverse: Matrix;
  standardErrors: Vector;
  tStatistics: Vector;
  pValues: Vector;
  /** Global F test that every slope is zero; null without intercept or slopes. */
  fStatistic: number | null;
  fPValue: number | null;
}

/**
 * Ordinary least squares through the normal equations
 * (X^T X) b = X^T y. The matrices of the visualizations are small and well
 * scaled, so the explicit inverse is accurate enough and gives the
 * covariance of the estimates at the same time. Returns null when X^T X is
 * singular, as with perfectly collinear columns.
 */
export function ols(x: Matrix, y: readonly number[], intercept = true): LinearFit | null {
  const n = x.length;
  const p = x[0]?.length ?? 0;
  if (n === 0 || p === 0) return null;
  const xt = transpose(x);
  const xtxInverse = inverse(multiply(xt, x));
  if (!xtxInverse) return null;
  const coefficients = multiplyVector(xtxInverse, multiplyVector(xt, [...y]));
  const fitted = multiplyVector(x, coefficients);
  const residuals = y.map((v, i) => v - (fitted[i] ?? 0));
  const rss = residuals.reduce((s, r) => s + r * r, 0);
  const center = intercept ? mean(y) : 0;
  const tss = y.reduce((s, v) => s + (v - center) ** 2, 0);
  const df = n - p;
  const sigma2 = df > 0 ? rss / df : NaN;
  const r2 = tss > 0 ? 1 - rss / tss : 0;
  const slopes = intercept ? p - 1 : p;
  const adjustedR2 = df > 0 && n - (intercept ? 1 : 0) > 0 ? 1 - (1 - r2) * ((n - (intercept ? 1 : 0)) / df) : NaN;
  const standardErrors = coefficients.map((_, j) => Math.sqrt(Math.max(0, sigma2 * (xtxInverse[j]?.[j] ?? 0))));
  const tStatistics = coefficients.map((b, j) => b / (standardErrors[j] ?? NaN));
  const pValues = tStatistics.map((t) => (df > 0 ? tPValue(t, df) : NaN));
  const fStatistic = slopes > 0 && df > 0 ? ((tss - rss) / slopes) / (rss / df) : null;
  return {
    coefficients,
    fitted,
    residuals,
    n,
    p,
    rss,
    tss,
    ess: tss - rss,
    r2,
    adjustedR2,
    sigma2,
    df,
    xtxInverse,
    standardErrors,
    tStatistics,
    pValues,
    fStatistic,
    fPValue: fStatistic === null ? null : fPValue(fStatistic, slopes, df),
  };
}

export interface SimpleFit extends LinearFit {
  intercept: number;
  slope: number;
  /** Mean of x and sum of squared deviations of x, used by the bands. */
  xMean: number;
  sxx: number;
  /** Pearson correlation between x and y. */
  correlation: number;
}

/** Least squares line y = b0 + b1 x, with b1 = Sxy / Sxx and b0 = ybar - b1 xbar. */
export function simpleRegression(x: readonly number[], y: readonly number[]): SimpleFit | null {
  const fit = ols(designMatrix([x]), y);
  if (!fit) return null;
  const xMean = mean(x);
  const yMean = mean(y);
  const sxx = x.reduce((s, v) => s + (v - xMean) ** 2, 0);
  const syy = y.reduce((s, v) => s + (v - yMean) ** 2, 0);
  const sxy = x.reduce((s, v, i) => s + (v - xMean) * ((y[i] ?? 0) - yMean), 0);
  return {
    ...fit,
    intercept: fit.coefficients[0] ?? 0,
    slope: fit.coefficients[1] ?? 0,
    xMean,
    sxx,
    correlation: sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0,
  };
}

/** Confidence interval b_j +- t_{1-a/2, n-p} se_j for every coefficient. */
export function coefficientIntervals(fit: LinearFit, level = 0.95): [number, number][] {
  const q = studentT(fit.df).quantile(1 - (1 - level) / 2);
  return fit.coefficients.map((b, j) => [b - q * (fit.standardErrors[j] ?? 0), b + q * (fit.standardErrors[j] ?? 0)]);
}

/**
 * Half widths at x0 of the confidence band for the mean response and of
 * the prediction band for a new observation. The prediction band adds the
 * variance of the new error, so it never narrows below t sigma.
 */
export function bandsAt(fit: SimpleFit, x0: number, level = 0.95): { mean: number; confidence: number; prediction: number } {
  const q = studentT(fit.df).quantile(1 - (1 - level) / 2);
  const sigma = Math.sqrt(fit.sigma2);
  const core = 1 / fit.n + (x0 - fit.xMean) ** 2 / fit.sxx;
  return {
    mean: fit.intercept + fit.slope * x0,
    confidence: q * sigma * Math.sqrt(core),
    prediction: q * sigma * Math.sqrt(1 + core),
  };
}

/** Prediction x0^T b for a row of the design matrix. */
export function predictRow(fit: LinearFit, row: readonly number[]): number {
  return row.reduce((s, v, j) => s + v * (fit.coefficients[j] ?? 0), 0);
}

/** Diagonal of the hat matrix H = X (X^T X)^(-1) X^T, the leverages. */
export function leverages(x: Matrix, xtxInverse: Matrix): Vector {
  return x.map((row) => {
    const v = multiplyVector(xtxInverse, row);
    return row.reduce((s, value, j) => s + value * (v[j] ?? 0), 0);
  });
}

/** Full hat matrix; only for small n, as in the projection visualizations. */
export function hatMatrix(x: Matrix, xtxInverse: Matrix): Matrix {
  return multiply(multiply(x, xtxInverse), transpose(x));
}

/**
 * Partial F test of a reduced model nested in a full one:
 * F = ((RSS_r - RSS_f) / q) / (RSS_f / (n - p_f)), with q extra coefficients.
 */
export function partialF(full: LinearFit, reduced: LinearFit): { f: number; df1: number; df2: number; pValue: number } {
  const df1 = full.p - reduced.p;
  const df2 = full.df;
  const f = ((reduced.rss - full.rss) / df1) / (full.rss / df2);
  return { f, df1, df2, pValue: fPValue(f, df1, df2) };
}

/** Weighted least squares: minimizes sum w_i r_i^2 by scaling each row by sqrt(w_i). */
export function wls(x: Matrix, y: readonly number[], weights: readonly number[], intercept = true): LinearFit | null {
  const root = weights.map((w) => Math.sqrt(Math.max(0, w)));
  const fit = ols(
    x.map((row, i) => row.map((v) => v * (root[i] ?? 0))),
    y.map((v, i) => v * (root[i] ?? 0)),
    false,
  );
  if (!fit) return null;
  // Report fitted values and residuals on the original scale; R squared uses the weighted sums.
  const fitted = x.map((row) => row.reduce((s, v, j) => s + v * (fit.coefficients[j] ?? 0), 0));
  const residuals = y.map((v, i) => v - (fitted[i] ?? 0));
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  const center = intercept ? weights.reduce((s, w, i) => s + w * (y[i] ?? 0), 0) / totalWeight : 0;
  const tss = y.reduce((s, v, i) => s + (weights[i] ?? 0) * (v - center) ** 2, 0);
  const r2 = tss > 0 ? 1 - fit.rss / tss : 0;
  return { ...fit, fitted, residuals, tss, ess: tss - fit.rss, r2 };
}

/** Information criteria of a Gaussian linear model with k estimated coefficients. */
export function informationCriteria(fit: LinearFit): { aic: number; bic: number; logLikelihood: number } {
  const n = fit.n;
  const logLikelihood = -0.5 * n * (Math.log((2 * Math.PI * fit.rss) / n) + 1);
  // The error variance counts as one more estimated parameter.
  const k = fit.p + 1;
  return { aic: -2 * logLikelihood + 2 * k, bic: -2 * logLikelihood + Math.log(n) * k, logLikelihood };
}

/** Mallows' Cp = RSS_p / sigma2_full - n + 2p, with sigma2 from the largest model. */
export function mallowsCp(fit: LinearFit, sigma2Full: number): number {
  return fit.rss / sigma2Full - fit.n + 2 * fit.p;
}
