import { chiSquare } from '../distributions/continuous.ts';
import { cholesky, inverse, multiply, multiplyVector, transpose, type Matrix, type Vector } from '../linalg/index.ts';
import { designMatrix, leverages, ols, type LinearFit } from './linear.ts';

export interface InfluenceMeasures {
  leverage: Vector;
  /** Internally studentized residuals r_i / (s sqrt(1 - h_i)). */
  standardized: Vector;
  /** Externally studentized residuals, with s computed without case i. */
  studentized: Vector;
  cooksDistance: Vector;
  dffits: Vector;
  /** DFBETAS[i][j]: change in coefficient j when case i is removed, in standard errors. */
  dfbetas: Matrix;
}

/**
 * Case deletion diagnostics from a single fit, through the closed forms
 * that avoid refitting n times: s_(i)^2 = ((n - p) s^2 - r_i^2 / (1 - h_i)) / (n - p - 1)
 * and b - b_(i) = (X^T X)^(-1) x_i r_i / (1 - h_i).
 */
export function influence(x: Matrix, fit: LinearFit): InfluenceMeasures {
  const h = leverages(x, fit.xtxInverse);
  const s2 = fit.sigma2;
  const { n, p } = fit;
  const standardized: number[] = [];
  const studentized: number[] = [];
  const cooksDistance: number[] = [];
  const dffits: number[] = [];
  const dfbetas: number[][] = [];
  fit.residuals.forEach((r, i) => {
    const hi = h[i] ?? 0;
    const oneMinus = Math.max(1e-12, 1 - hi);
    const internal = r / Math.sqrt(s2 * oneMinus);
    const s2Deleted = ((n - p) * s2 - (r * r) / oneMinus) / (n - p - 1);
    const external = r / Math.sqrt(Math.max(1e-300, s2Deleted * oneMinus));
    standardized.push(internal);
    studentized.push(external);
    cooksDistance.push(((internal * internal) / p) * (hi / oneMinus));
    dffits.push(external * Math.sqrt(hi / oneMinus));
    const shift = multiplyVector(fit.xtxInverse, x[i] ?? []).map((v) => (v * r) / oneMinus);
    dfbetas.push(shift.map((d, j) => d / Math.sqrt(Math.max(1e-300, s2Deleted * (fit.xtxInverse[j]?.[j] ?? 0)))));
  });
  return { leverage: h, standardized, studentized, cooksDistance, dffits, dfbetas };
}

/**
 * Variance inflation factor of each predictor column (no intercept column
 * in `predictors`): 1 / (1 - R_j^2), with R_j^2 from regressing column j on
 * the others with an intercept.
 */
export function vif(predictors: readonly (readonly number[])[]): number[] {
  return predictors.map((column, j) => {
    const others = predictors.filter((_, k) => k !== j);
    const fit = ols(designMatrix(others), column);
    if (!fit) return Infinity;
    return fit.r2 >= 1 ? Infinity : 1 / (1 - fit.r2);
  });
}

/** Durbin-Watson statistic sum (e_t - e_{t-1})^2 / sum e_t^2, near 2 without first order autocorrelation. */
export function durbinWatson(residuals: readonly number[]): number {
  let numerator = 0;
  for (let t = 1; t < residuals.length; t += 1) numerator += ((residuals[t] ?? 0) - (residuals[t - 1] ?? 0)) ** 2;
  const denominator = residuals.reduce((s, e) => s + e * e, 0);
  return denominator > 0 ? numerator / denominator : NaN;
}

/** Lag one autocorrelation of the residuals. */
export function residualAutocorrelation(residuals: readonly number[]): number {
  const m = residuals.reduce((s, e) => s + e, 0) / Math.max(1, residuals.length);
  let numerator = 0;
  let denominator = 0;
  residuals.forEach((e, t) => {
    denominator += (e - m) ** 2;
    if (t > 0) numerator += (e - m) * ((residuals[t - 1] ?? 0) - m);
  });
  return denominator > 0 ? numerator / denominator : 0;
}

/**
 * Koenker's studentized Breusch-Pagan test: regress the squared residuals
 * on the predictors; n R^2 is chi squared with as many degrees of freedom
 * as predictors under homoscedasticity.
 */
export function breuschPagan(predictors: readonly (readonly number[])[], residuals: readonly number[]): { statistic: number; df: number; pValue: number } {
  const squared = residuals.map((e) => e * e);
  const aux = ols(designMatrix(predictors), squared);
  const df = predictors.length;
  const statistic = (aux?.r2 ?? 0) * residuals.length;
  return { statistic, df, pValue: 1 - chiSquare(df).cdf(statistic) };
}

/**
 * White's test: like Breusch-Pagan but the auxiliary regression also has
 * the squares and cross products of the predictors, so it detects
 * heteroscedasticity of any smooth form.
 */
export function whiteTest(predictors: readonly (readonly number[])[], residuals: readonly number[]): { statistic: number; df: number; pValue: number } {
  const terms: number[][] = predictors.map((c) => [...c]);
  for (let a = 0; a < predictors.length; a += 1) {
    for (let b = a; b < predictors.length; b += 1) {
      terms.push((predictors[a] ?? []).map((v, i) => v * (predictors[b]?.[i] ?? 0)));
    }
  }
  const squared = residuals.map((e) => e * e);
  const aux = ols(designMatrix(terms), squared);
  const df = terms.length;
  const statistic = (aux?.r2 ?? 0) * residuals.length;
  return { statistic, df, pValue: 1 - chiSquare(df).cdf(statistic) };
}

export type RobustType = 'HC0' | 'HC1' | 'HC3';

/**
 * Heteroscedasticity consistent standard errors from the sandwich
 * (X^T X)^(-1) X^T diag(w_i e_i^2) X (X^T X)^(-1). HC1 rescales by
 * n / (n - p); HC3 divides each squared residual by (1 - h_i)^2.
 */
export function robustStandardErrors(x: Matrix, fit: LinearFit, type: RobustType = 'HC1'): number[] {
  const h = type === 'HC3' ? leverages(x, fit.xtxInverse) : [];
  const p = fit.p;
  const meat: number[][] = Array.from({ length: p }, () => Array.from({ length: p }, () => 0));
  x.forEach((row, i) => {
    const e = fit.residuals[i] ?? 0;
    const weight = type === 'HC3' ? (e * e) / Math.max(1e-12, (1 - (h[i] ?? 0)) ** 2) : e * e;
    for (let a = 0; a < p; a += 1) {
      for (let b = 0; b < p; b += 1) (meat[a] as number[])[b] = (meat[a]?.[b] ?? 0) + weight * (row[a] ?? 0) * (row[b] ?? 0);
    }
  });
  const sandwich = multiply(multiply(fit.xtxInverse, meat), fit.xtxInverse);
  const scale = type === 'HC1' ? fit.n / (fit.n - p) : 1;
  return sandwich.map((row, j) => Math.sqrt(Math.max(0, scale * (row[j] ?? 0))));
}

/**
 * Generalized least squares with a known error covariance S: with the
 * Cholesky factor S = L L^T, whitening by L^(-1) turns the model into one
 * with uncorrelated equal variance errors, where ordinary least squares
 * applies.
 */
export function gls(x: Matrix, y: readonly number[], covariance: Matrix): LinearFit | null {
  const lower = cholesky(covariance);
  if (!lower) return null;
  const lowerInverse = inverse(lower);
  if (!lowerInverse) return null;
  const xw = multiply(lowerInverse, x);
  const yw = multiplyVector(lowerInverse, [...y]);
  return ols(xw, yw, false);
}

/** Correlation matrix AR(1): rho^|i - j|, the covariance of autocorrelated errors with unit variance. */
export function ar1Covariance(n: number, rho: number): Matrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => rho ** Math.abs(i - j)));
}

/** Residuals against fitted values sorted by fitted value, the data of a residual plot. */
export function residualPlotData(fit: LinearFit): { fitted: number; residual: number }[] {
  return fit.fitted.map((f, i) => ({ fitted: f, residual: fit.residuals[i] ?? 0 })).sort((a, b) => a.fitted - b.fitted);
}

/** Theoretical normal quantiles paired with sorted standardized residuals, for a QQ plot. */
export function normalQQ(values: readonly number[], quantile: (p: number) => number): { theoretical: number; sample: number }[] {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  return sorted.map((v, i) => ({ theoretical: quantile((i + 0.625) / (n + 0.25)), sample: v }));
}


/**
 * Jarque-Bera normality test from the sample skewness S and excess kurtosis
 * K: JB = n (S^2 + K^2 / 4) / 6, asymptotically chi squared with 2 degrees
 * of freedom under normality, whose upper tail is exp(-JB / 2).
 */
export function jarqueBera(values: readonly number[]): { statistic: number; skewness: number; excessKurtosis: number; pValue: number } {
  const n = values.length;
  const m = values.reduce((s, v) => s + v, 0) / Math.max(1, n);
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  values.forEach((v) => {
    const d = v - m;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  });
  m2 /= n;
  m3 /= n;
  m4 /= n;
  // Moment estimators (divided by n), the form used in the original test.
  const skew = m2 > 0 ? m3 / m2 ** 1.5 : 0;
  const kurt = m2 > 0 ? m4 / (m2 * m2) - 3 : 0;
  const statistic = (n * (skew * skew + (kurt * kurt) / 4)) / 6;
  return { statistic, skewness: skew, excessKurtosis: kurt, pValue: Math.exp(-statistic / 2) };
}

/**
 * Exact covariance matrices of the ordinary and generalized least squares
 * estimators for a fixed design when Var(e) = S: the sandwich
 * (X^T X)^(-1) X^T S X (X^T X)^(-1) for least squares and (X^T S^(-1) X)^(-1)
 * for generalized least squares, which Aitken's theorem makes the smaller one.
 * Also returns the matrix s^2 (X^T X)^(-1) that ordinary least squares would
 * report on average, with s^2 replaced by its expectation tr(M S) / (n - p).
 */
export function estimatorCovariances(x: Matrix, covariance: Matrix): { ols: Matrix; gls: Matrix; olsReported: Matrix } | null {
  const xt = transpose(x);
  const xtxInverse = inverse(multiply(xt, x));
  const sInverse = inverse(covariance);
  if (!xtxInverse || !sInverse) return null;
  const ols = multiply(multiply(xtxInverse, multiply(multiply(xt, covariance), x)), xtxInverse);
  const gls = inverse(multiply(multiply(xt, sInverse), x));
  if (!gls) return null;
  const n = x.length;
  const p = x[0]?.length ?? 0;
  const hat = multiply(multiply(x, xtxInverse), xt);
  // E[e^T M e] = tr(M S) with M = I - H, so the expected residual variance is tr(S) - tr(H S) over n - p.
  const traceS = covariance.reduce((s, row, i) => s + (row[i] ?? 0), 0);
  const traceHS = hat.reduce((s, row, i) => s + row.reduce((t, value, j) => t + value * (covariance[j]?.[i] ?? 0), 0), 0);
  const s2 = (traceS - traceHS) / Math.max(1, n - p);
  return { ols, gls, olsReported: xtxInverse.map((row) => row.map((value) => value * s2)) };
}
