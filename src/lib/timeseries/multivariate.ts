import { fisherF } from '../distributions/continuous.ts';
import {
  cholesky,
  eigenSymmetric,
  inverse,
  multiply,
  multiplyVector,
  transpose,
  type Matrix,
} from '../linalg/index.ts';
import type { Random } from '../random/index.ts';
import { mean } from '../stats/index.ts';
import { adfTest, ols, type CriticalValues } from './unitRoot.ts';

/** Multivariate series as an array of time points, each a vector of k variables. */
export type Multiseries = number[][];

export interface VarSpec {
  /** Coefficient matrices A_1..A_p in y_t = c + A_1 y_{t-1} + ... + e_t. */
  coefficients: Matrix[];
  constant: number[];
  /** Innovation covariance. */
  sigma: Matrix;
}

/** Simulates a VAR(p) with Gaussian innovations drawn through the Cholesky factor of sigma. */
export function simulateVar(spec: VarSpec, n: number, random: Random, burnIn = 200): Multiseries {
  const k = spec.constant.length;
  const l =
    cholesky(spec.sigma) ??
    spec.sigma.map((r, i) => r.map((_, j) => (i === j ? Math.sqrt(r[i] ?? 0) : 0)));
  const y: Multiseries = [];
  for (let t = 0; t < n + burnIn; t += 1) {
    const z = Array.from({ length: k }, () => random.normal());
    const e = multiplyVector(l, z);
    const v = spec.constant.map((c, i) => c + (e[i] ?? 0));
    spec.coefficients.forEach((a, lagIndex) => {
      const past = y[t - lagIndex - 1];
      if (!past) return;
      const contribution = multiplyVector(a, past);
      contribution.forEach((c, i) => {
        v[i] = (v[i] ?? 0) + c;
      });
    });
    y.push(v);
  }
  return y.slice(burnIn);
}

export interface VarFit extends VarSpec {
  residuals: Multiseries;
}

/** Equation-by-equation least squares fit of a VAR(p) with constant. */
export function fitVar(series: Multiseries, p: number): VarFit | null {
  const k = series[0]?.length ?? 0;
  const rows: number[][] = [];
  for (let t = p; t < series.length; t += 1) {
    const row = [1];
    for (let j = 1; j <= p; j += 1) row.push(...(series[t - j] ?? []));
    rows.push(row);
  }
  const coefficients: Matrix[] = Array.from({ length: p }, () =>
    Array.from({ length: k }, () => Array.from({ length: k }, () => 0)),
  );
  const constant: number[] = [];
  const residualColumns: number[][] = [];
  for (let i = 0; i < k; i += 1) {
    const y = series.slice(p).map((v) => v[i] ?? 0);
    const fit = ols(rows, y);
    if (!fit) return null;
    constant.push(fit.coefficients[0] ?? 0);
    for (let j = 0; j < p; j += 1) {
      const row = coefficients[j]?.[i];
      if (row) for (let c = 0; c < k; c += 1) row[c] = fit.coefficients[1 + j * k + c] ?? 0;
    }
    residualColumns.push(fit.residuals);
  }
  const n = rows.length;
  const residuals = Array.from({ length: n }, (_, t) => residualColumns.map((col) => col[t] ?? 0));
  const sigma = Array.from({ length: k }, (_, a) =>
    Array.from(
      { length: k },
      (_, b) => residuals.reduce((s, e) => s + (e[a] ?? 0) * (e[b] ?? 0), 0) / n,
    ),
  );
  return { coefficients, constant, sigma, residuals };
}

/** Moving-average matrices Psi_0 = I, Psi_h = sum_j A_j Psi_{h-j}. */
export function varMaMatrices(coefficients: readonly Matrix[], horizon: number): Matrix[] {
  const k = coefficients[0]?.length ?? 0;
  const psi: Matrix[] = [
    Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0))),
  ];
  for (let h = 1; h <= horizon; h += 1) {
    let m: Matrix = Array.from({ length: k }, () => Array.from({ length: k }, () => 0));
    coefficients.forEach((a, j) => {
      if (h - j - 1 < 0) return;
      const prod = multiply(a, psi[h - j - 1] ?? []);
      m = m.map((row, r) => row.map((v, c) => v + (prod[r]?.[c] ?? 0)));
    });
    psi.push(m);
  }
  return psi;
}

/**
 * Orthogonalized impulse responses Theta_h = Psi_h L, with L the Cholesky
 * factor of the innovation covariance: column j is the response to a one
 * standard deviation shock in variable j, given the variable ordering.
 */
export function impulseResponse(spec: VarSpec, horizon: number, orthogonal = true): Matrix[] {
  const psi = varMaMatrices(spec.coefficients, horizon);
  if (!orthogonal) return psi;
  const l = cholesky(spec.sigma);
  return l ? psi.map((p) => multiply(p, l)) : psi;
}

/**
 * Forecast error variance decomposition: share of the h-step forecast error
 * variance of each variable due to each orthogonalized shock.
 * result[h][i][j] is the share of variable i explained by shock j.
 */
export function varianceDecomposition(spec: VarSpec, horizon: number): Matrix[] {
  const theta = impulseResponse(spec, horizon);
  const k = spec.constant.length;
  const out: Matrix[] = [];
  const acc = Array.from({ length: k }, () => Array.from({ length: k }, () => 0));
  for (let h = 0; h < horizon; h += 1) {
    const t = theta[h] ?? [];
    for (let i = 0; i < k; i += 1)
      for (let j = 0; j < k; j += 1)
        (acc[i] as number[])[j] = (acc[i]?.[j] ?? 0) + (t[i]?.[j] ?? 0) ** 2;
    out.push(
      acc.map((row) => {
        const total = row.reduce((a, b) => a + b, 0);
        return row.map((v) => (total === 0 ? 0 : v / total));
      }),
    );
  }
  return out;
}

export interface GrangerResult {
  statistic: number;
  df1: number;
  df2: number;
  pValue: number;
}

/**
 * Granger causality F test of whether p lags of x help predict y beyond p
 * lags of y.
 */
export function grangerTest(y: readonly number[], x: readonly number[], p: number): GrangerResult {
  const restricted: number[][] = [];
  const full: number[][] = [];
  const target: number[] = [];
  for (let t = p; t < y.length; t += 1) {
    const r = [1];
    for (let j = 1; j <= p; j += 1) r.push(y[t - j] ?? 0);
    const f = [...r];
    for (let j = 1; j <= p; j += 1) f.push(x[t - j] ?? 0);
    restricted.push(r);
    full.push(f);
    target.push(y[t] ?? 0);
  }
  const rss = (rows: number[][]) =>
    (ols(rows, target)?.residuals ?? []).reduce((a, e) => a + e * e, 0);
  const r0 = rss(restricted);
  const r1 = rss(full);
  const df1 = p;
  const df2 = target.length - (2 * p + 1);
  const statistic = (r0 - r1) / df1 / (r1 / df2);
  return { statistic, df1, df2, pValue: 1 - fisherF(df1, df2).cdf(statistic) };
}

/** Sample cross-correlation corr(x_{t+h}, y_t) for h = -maxLag..maxLag. */
export function crossCorrelation(
  x: readonly number[],
  y: readonly number[],
  maxLag: number,
): { lag: number; value: number }[] {
  const n = Math.min(x.length, y.length);
  const mx = mean(x.slice(0, n));
  const my = mean(y.slice(0, n));
  const sx = Math.sqrt(x.slice(0, n).reduce((a, v) => a + (v - mx) ** 2, 0) / n);
  const sy = Math.sqrt(y.slice(0, n).reduce((a, v) => a + (v - my) ** 2, 0) / n);
  const out: { lag: number; value: number }[] = [];
  for (let h = -maxLag; h <= maxLag; h += 1) {
    let s = 0;
    for (let t = 0; t < n; t += 1) {
      const u = t + h;
      if (u < 0 || u >= n) continue;
      s += ((x[u] ?? 0) - mx) * ((y[t] ?? 0) - my);
    }
    out.push({ lag: h, value: s / n / (sx * sy) });
  }
  return out;
}

/** MacKinnon (2010) critical values of the Engle-Granger test for two variables with constant. */
export function engleGrangerCriticalValues(sampleSize: number): CriticalValues {
  const t = sampleSize;
  return {
    '1%': -3.89644 - 10.9519 / t - 22.527 / t ** 2,
    '5%': -3.33613 - 6.1101 / t - 6.823 / t ** 2,
    '10%': -3.04445 - 4.2412 / t - 2.72 / t ** 2,
  };
}

export interface EngleGrangerResult {
  /** Cointegrating regression y = a + b x. */
  intercept: number;
  slope: number;
  residuals: number[];
  statistic: number;
  criticalValues: CriticalValues;
}

/**
 * Engle-Granger two-step test: regress y on x, then test the residuals for a
 * unit root with a Dickey-Fuller regression without deterministic terms.
 */
export function engleGranger(
  y: readonly number[],
  x: readonly number[],
  lags = 1,
): EngleGrangerResult {
  const fit = ols(
    x.map((v) => [1, v]),
    y,
  );
  const residuals = fit?.residuals ?? [];
  const adf = adfTest(residuals, lags, 'n');
  return {
    intercept: fit?.coefficients[0] ?? NaN,
    slope: fit?.coefficients[1] ?? NaN,
    residuals,
    statistic: adf.statistic,
    criticalValues: engleGrangerCriticalValues(adf.observations),
  };
}

export interface JohansenResult {
  /** Squared canonical correlations, largest first. */
  eigenvalues: number[];
  /** Trace statistics for H0: rank <= r, r = 0..k-1. */
  trace: number[];
  /** 5 % critical values for the trace test with an unrestricted constant (k - r = 1, 2, 3). */
  critical5: number[];
}

/**
 * Johansen trace test for a VAR in levels with one lag in differences
 * (VECM with constant): eigenvalues of S11^{-1} S10 S00^{-1} S01 from the
 * residuals of the differences and the lagged levels on the lagged differences.
 */
export function johansenTest(series: Multiseries, lagDiff = 1): JohansenResult {
  const k = series[0]?.length ?? 0;
  const dy = series.slice(1).map((v, t) => v.map((c, i) => c - (series[t]?.[i] ?? 0)));
  const rows: number[][] = [];
  const dep0: number[][] = [];
  const dep1: number[][] = [];
  for (let t = lagDiff; t < dy.length; t += 1) {
    const row = [1];
    for (let j = 1; j <= lagDiff; j += 1) row.push(...(dy[t - j] ?? []));
    rows.push(row);
    dep0.push(dy[t] ?? []);
    dep1.push(series[t] ?? []);
  }
  const resid = (dep: number[][]) => {
    const cols = Array.from(
      { length: k },
      (_, i) =>
        ols(
          rows,
          dep.map((v) => v[i] ?? 0),
        )?.residuals ?? [],
    );
    return dep.map((_, t) => cols.map((c) => c[t] ?? 0));
  };
  const r0 = resid(dep0);
  const r1 = resid(dep1);
  const n = r0.length;
  const s = (a: number[][], b: number[][]) =>
    Array.from({ length: k }, (_, i) =>
      Array.from(
        { length: k },
        (_, j) => a.reduce((acc, v, t) => acc + (v[i] ?? 0) * (b[t]?.[j] ?? 0), 0) / n,
      ),
    );
  const s00 = s(r0, r0);
  const s01 = s(r0, r1);
  const s10 = transpose(s01);
  const s11 = s(r1, r1);
  const l = cholesky(s11);
  const s00Inv = inverse(s00);
  if (!l || !s00Inv) return { eigenvalues: [], trace: [], critical5: [] };
  const lInv = inverse(l) ?? l;
  const c = multiply(multiply(multiply(multiply(lInv, s10), s00Inv), s01), transpose(lInv));
  const eig = eigenSymmetric(c)
    .values.slice()
    .sort((a, b) => b - a);
  const trace = eig.map(
    (_, r) => -n * eig.slice(r).reduce((acc, lambda) => acc + Math.log(1 - lambda), 0),
  );
  const table = [3.8415, 15.4947, 29.7971];
  return { eigenvalues: eig, trace, critical5: eig.map((_, r) => table[k - r - 1] ?? NaN) };
}

/**
 * Simulates a bivariate cointegrated system: x is a random walk and
 * y = beta x + u with stationary AR(1) deviations u, the error-correction form
 * Delta y_t = -(1 - rho) (y_{t-1} - beta x_{t-1}) + beta Delta x_t + e_t.
 */
export function simulateCointegrated(
  beta: number,
  rho: number,
  n: number,
  random: Random,
): Multiseries {
  let x = 0;
  let u = 0;
  const out: Multiseries = [];
  for (let t = 0; t < n; t += 1) {
    x += random.normal();
    u = rho * u + random.normal(0, 0.5);
    out.push([x, beta * x + u]);
  }
  return out;
}

/**
 * VARMA(1,1) simulation: y_t = A y_{t-1} + e_t + M e_{t-1} with independent
 * standard normal innovations.
 */
export function simulateVarma(
  a: Matrix,
  m: Matrix,
  n: number,
  random: Random,
  burnIn = 200,
): Multiseries {
  const k = a.length;
  let y = Array.from({ length: k }, () => 0);
  let ePrev = Array.from({ length: k }, () => 0);
  const out: Multiseries = [];
  for (let t = 0; t < n + burnIn; t += 1) {
    const e = Array.from({ length: k }, () => random.normal());
    const ay = multiplyVector(a, y);
    const me = multiplyVector(m, ePrev);
    y = ay.map((v, i) => v + (e[i] ?? 0) + (me[i] ?? 0));
    ePrev = e;
    if (t >= burnIn) out.push(y);
  }
  return out;
}
