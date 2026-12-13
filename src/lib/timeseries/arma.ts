import type { Random } from '../random/index.ts';
import { acf, pacfFromAcf } from './basics.ts';
import { ols } from './unitRoot.ts';

export interface ArmaSpec {
  /** AR coefficients phi_1..phi_p in y_t = phi_1 y_{t-1} + ... + e_t + theta_1 e_{t-1} + ... */
  ar: readonly number[];
  /** MA coefficients theta_1..theta_q. */
  ma: readonly number[];
  sigma: number;
  /** Constant c added at every step. */
  constant?: number;
}

/**
 * Simulates an ARMA(p, q) process, discarding a burn-in so that the result
 * does not depend on the zero starting values.
 */
export function simulateArma(spec: ArmaSpec, n: number, random: Random, burnIn = 200): number[] {
  const p = spec.ar.length;
  const q = spec.ma.length;
  const y: number[] = [];
  const e: number[] = [];
  const total = n + burnIn;
  for (let t = 0; t < total; t += 1) {
    const et = random.normal(0, spec.sigma);
    let v = (spec.constant ?? 0) + et;
    for (let i = 1; i <= p; i += 1) v += (spec.ar[i - 1] ?? 0) * (y[t - i] ?? 0);
    for (let j = 1; j <= q; j += 1) v += (spec.ma[j - 1] ?? 0) * (e[t - j] ?? 0);
    y.push(v);
    e.push(et);
  }
  return y.slice(burnIn);
}

/** psi weights of the causal MA(infinity) representation y_t = sum psi_j e_{t-j}, psi_0 = 1. */
export function psiWeights(ar: readonly number[], ma: readonly number[], count: number): number[] {
  const psi: number[] = [];
  for (let j = 0; j < count; j += 1) {
    let v = j === 0 ? 1 : (ma[j - 1] ?? 0);
    for (let i = 1; i <= Math.min(j, ar.length); i += 1) v += (ar[i - 1] ?? 0) * (psi[j - i] ?? 0);
    psi.push(v);
  }
  return psi;
}

/**
 * Theoretical autocorrelations of a causal ARMA process at lags 0..maxLag,
 * from a long truncation of the psi weights: gamma(h) = sigma^2 sum psi_j psi_{j+h}.
 */
export function theoreticalAcf(
  ar: readonly number[],
  ma: readonly number[],
  maxLag: number,
  terms = 2000,
): number[] {
  const psi = psiWeights(ar, ma, terms + maxLag);
  const gamma = (h: number) => {
    let s = 0;
    for (let j = 0; j < terms; j += 1) s += (psi[j] ?? 0) * (psi[j + h] ?? 0);
    return s;
  };
  const g0 = gamma(0);
  return Array.from({ length: maxLag + 1 }, (_, h) => gamma(h) / g0);
}

/** Theoretical partial autocorrelations at lags 1..maxLag. */
export function theoreticalPacf(
  ar: readonly number[],
  ma: readonly number[],
  maxLag: number,
): number[] {
  return pacfFromAcf(theoreticalAcf(ar, ma, maxLag), maxLag);
}

export interface Complex {
  re: number;
  im: number;
}

/**
 * Roots of the polynomial c_0 + c_1 z + ... + c_k z^k (coefficients in
 * increasing degree) by the Durand-Kerner iteration.
 */
export function polynomialRoots(coefficients: readonly number[]): Complex[] {
  let deg = coefficients.length - 1;
  while (deg > 0 && Math.abs(coefficients[deg] ?? 0) < 1e-14) deg -= 1;
  if (deg < 1) return [];
  const lead = coefficients[deg] ?? 1;
  const a = coefficients.slice(0, deg + 1).map((c) => c / lead);
  const mul = (x: Complex, y: Complex): Complex => ({
    re: x.re * y.re - x.im * y.im,
    im: x.re * y.im + x.im * y.re,
  });
  const sub = (x: Complex, y: Complex): Complex => ({ re: x.re - y.re, im: x.im - y.im });
  const div = (x: Complex, y: Complex): Complex => {
    const d = y.re * y.re + y.im * y.im || 1e-300;
    return { re: (x.re * y.re + x.im * y.im) / d, im: (x.im * y.re - x.re * y.im) / d };
  };
  const evalAt = (z: Complex): Complex => {
    let r: Complex = { re: 1, im: 0 };
    for (let i = deg - 1; i >= 0; i -= 1) r = { re: mul(r, z).re + (a[i] ?? 0), im: mul(r, z).im };
    return r;
  };
  let roots: Complex[] = Array.from({ length: deg }, (_, k) => {
    const angle = (2 * Math.PI * k) / deg + 0.4;
    return { re: 0.9 * Math.cos(angle), im: 0.9 * Math.sin(angle) };
  });
  for (let it = 0; it < 500; it += 1) {
    let change = 0;
    roots = roots.map((z, i) => {
      let den: Complex = { re: 1, im: 0 };
      roots.forEach((w, j) => {
        if (j !== i) den = mul(den, sub(z, w));
      });
      const next = sub(z, div(evalAt(z), den));
      change = Math.max(change, Math.hypot(next.re - z.re, next.im - z.im));
      return next;
    });
    if (change < 1e-13) break;
  }
  return roots;
}

/** Roots of the AR polynomial 1 - phi_1 z - ... - phi_p z^p. */
export function arRoots(ar: readonly number[]): Complex[] {
  return polynomialRoots([1, ...ar.map((c) => -c)]);
}

/** Roots of the MA polynomial 1 + theta_1 z + ... + theta_q z^q. */
export function maRoots(ma: readonly number[]): Complex[] {
  return polynomialRoots([1, ...ma]);
}

/** Causal (stationary) when every AR root lies outside the unit circle. */
export function isCausal(ar: readonly number[]): boolean {
  return arRoots(ar).every((z) => Math.hypot(z.re, z.im) > 1 + 1e-9);
}

/** Invertible when every MA root lies outside the unit circle. */
export function isInvertible(ma: readonly number[]): boolean {
  return maRoots(ma).every((z) => Math.hypot(z.re, z.im) > 1 + 1e-9);
}

/** Integrates d times: inverse of differencing, using the given initial values for each order. */
export function integrate(differences: readonly number[], initial: readonly number[]): number[] {
  let out = [...differences];
  for (let k = initial.length - 1; k >= 0; k -= 1) {
    const level = [initial[k] ?? 0];
    for (const v of out) level.push((level[level.length - 1] ?? 0) + v);
    out = level;
  }
  return out;
}

/** Simulates ARIMA(p, d, q): an ARMA series integrated d times starting from zero. */
export function simulateArima(spec: ArmaSpec, d: number, n: number, random: Random): number[] {
  const w = simulateArma(spec, n - d, random);
  return integrate(
    w,
    Array.from({ length: d }, () => 0),
  );
}

export interface ArFit {
  coefficients: number[];
  constant: number;
  sigma2: number;
  residuals: number[];
}

/** Yule-Walker estimate of AR(p) coefficients from the sample autocorrelations. */
export function yuleWalker(series: readonly number[], p: number): number[] {
  const r = acf(series, p);
  let phi: number[] = [];
  let v = 1;
  for (let k = 1; k <= p; k += 1) {
    let num = r[k] ?? 0;
    for (let j = 1; j < k; j += 1) num -= (phi[j - 1] ?? 0) * (r[k - j] ?? 0);
    const kk = num / v;
    phi = [...phi.map((c, j) => c - kk * (phi[k - 2 - j] ?? 0)), kk];
    v *= 1 - kk * kk;
  }
  return phi;
}

/** Least-squares fit of an AR(p) with constant, conditioning on the first p values. */
export function fitAr(series: readonly number[], p: number): ArFit | null {
  const rows: number[][] = [];
  const y: number[] = [];
  for (let t = p; t < series.length; t += 1) {
    const row = [1];
    for (let i = 1; i <= p; i += 1) row.push(series[t - i] ?? 0);
    rows.push(row);
    y.push(series[t] ?? 0);
  }
  const fit = ols(rows, y);
  if (!fit) return null;
  const sse = fit.residuals.reduce((a, e) => a + e * e, 0);
  return {
    constant: fit.coefficients[0] ?? 0,
    coefficients: fit.coefficients.slice(1),
    sigma2: sse / y.length,
    residuals: fit.residuals,
  };
}

export interface ArmaFit {
  ar: number[];
  ma: number[];
  constant: number;
  sigma2: number;
  residuals: number[];
  logLikelihood: number;
  /** Number of estimated parameters including the variance. */
  parameters: number;
  observations: number;
}

/**
 * Conditional sum of squares residuals of an ARMA model with constant,
 * starting with zero past errors and conditioning on the first p values.
 */
export function armaResiduals(
  series: readonly number[],
  ar: readonly number[],
  ma: readonly number[],
  constant: number,
): number[] {
  const p = ar.length;
  const e: number[] = series.map(() => 0);
  for (let t = p; t < series.length; t += 1) {
    let f = constant;
    for (let i = 1; i <= p; i += 1) f += (ar[i - 1] ?? 0) * (series[t - i] ?? 0);
    for (let j = 1; j <= ma.length; j += 1)
      f += (ma[j - 1] ?? 0) * (t - j >= p ? (e[t - j] ?? 0) : 0);
    e[t] = (series[t] ?? 0) - f;
  }
  return e.slice(p);
}

/**
 * ARMA(p, q) by the Hannan-Rissanen method: a long autoregression estimates
 * the innovations, then a regression on lagged values and lagged estimated
 * innovations gives the coefficients. The Gaussian conditional
 * log-likelihood of the resulting residuals is reported.
 */
export function fitArma(series: readonly number[], p: number, q: number): ArmaFit | null {
  let ar: number[];
  let ma: number[] = [];
  let constant: number;
  if (q === 0) {
    const f = fitAr(series, p);
    if (!f) return null;
    ar = f.coefficients;
    constant = f.constant;
  } else {
    const m = Math.min(
      Math.max(p + q + 5, Math.round(Math.log(series.length) ** 2)),
      Math.floor(series.length / 4),
    );
    const long = fitAr(series, m);
    if (!long) return null;
    const innov = series.map(() => 0);
    long.residuals.forEach((r, i) => {
      innov[i + m] = r;
    });
    const start = m + Math.max(p, q);
    const rows: number[][] = [];
    const y: number[] = [];
    for (let t = start; t < series.length; t += 1) {
      const row = [1];
      for (let i = 1; i <= p; i += 1) row.push(series[t - i] ?? 0);
      for (let j = 1; j <= q; j += 1) row.push(innov[t - j] ?? 0);
      rows.push(row);
      y.push(series[t] ?? 0);
    }
    const fit = ols(rows, y);
    if (!fit) return null;
    constant = fit.coefficients[0] ?? 0;
    ar = fit.coefficients.slice(1, 1 + p);
    ma = fit.coefficients.slice(1 + p);
  }
  const residuals = armaResiduals(series, ar, ma, constant);
  const n = residuals.length;
  const sigma2 = residuals.reduce((a, e) => a + e * e, 0) / n;
  const logLikelihood = -0.5 * n * (Math.log(2 * Math.PI * sigma2) + 1);
  return {
    ar,
    ma,
    constant,
    sigma2,
    residuals,
    logLikelihood,
    parameters: p + q + 2,
    observations: n,
  };
}

export interface InformationCriteria {
  aic: number;
  aicc: number;
  bic: number;
}

/** AIC = -2 log L + 2k, AICc with the small-sample correction, BIC = -2 log L + k log n. */
export function informationCriteria(
  logLikelihood: number,
  k: number,
  n: number,
): InformationCriteria {
  const aic = -2 * logLikelihood + 2 * k;
  return {
    aic,
    aicc: aic + (2 * k * (k + 1)) / Math.max(1, n - k - 1),
    bic: -2 * logLikelihood + k * Math.log(n),
  };
}

export interface ArmaForecast {
  mean: number[];
  /** Standard deviation of the h-step forecast error. */
  sd: number[];
}

/**
 * h-step forecasts of an ARMA model from the end of the series and the
 * standard deviation of the forecast error, sigma sqrt(sum_{j<h} psi_j^2).
 */
export function forecastArma(
  series: readonly number[],
  model: {
    ar: readonly number[];
    ma: readonly number[];
    constant: number;
    sigma2: number;
    residuals: readonly number[];
  },
  horizon: number,
): ArmaForecast {
  const y = [...series];
  const e = [...series.map(() => 0)];
  const offset = series.length - model.residuals.length;
  model.residuals.forEach((r, i) => {
    e[i + offset] = r;
  });
  const n = series.length;
  const mean: number[] = [];
  for (let h = 1; h <= horizon; h += 1) {
    const t = n + h - 1;
    let f = model.constant;
    model.ar.forEach((c, i) => {
      f += c * (y[t - i - 1] ?? 0);
    });
    model.ma.forEach((c, j) => {
      f += c * (t - j - 1 < n ? (e[t - j - 1] ?? 0) : 0);
    });
    y.push(f);
    e.push(0);
    mean.push(f);
  }
  const psi = psiWeights(model.ar, model.ma, horizon);
  const sd: number[] = [];
  let acc = 0;
  for (let h = 0; h < horizon; h += 1) {
    acc += (psi[h] ?? 0) ** 2;
    sd.push(Math.sqrt(model.sigma2 * acc));
  }
  return { mean, sd };
}
