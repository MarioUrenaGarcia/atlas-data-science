import { inverse, multiply, multiplyVector, transpose } from '../linalg/index.ts';

/**
 * Weighted moving average over the last w = weights.length values, with the
 * most recent value receiving weights[w - 1]. Weights are normalized to sum
 * one. NaN where the window is incomplete.
 */
export function weightedMovingAverage(
  series: readonly number[],
  weights: readonly number[],
): number[] {
  const w = weights.length;
  const total = weights.reduce((a, b) => a + b, 0);
  return series.map((_, t) => {
    if (t < w - 1) return NaN;
    let s = 0;
    for (let j = 0; j < w; j += 1) s += (weights[j] ?? 0) * (series[t - w + 1 + j] ?? 0);
    return s / total;
  });
}

export interface SesResult {
  /** Level after observing y_t, one per observation. */
  level: number[];
  /** One-step forecasts: fitted[t] is the forecast of y_t made at t - 1. */
  fitted: number[];
  sse: number;
}

/**
 * Simple exponential smoothing: l_t = alpha y_t + (1 - alpha) l_{t-1}, with
 * the one-step forecast of y_{t+1} equal to l_t.
 */
export function simpleExponentialSmoothing(
  series: readonly number[],
  alpha: number,
  initialLevel = series[0] ?? 0,
): SesResult {
  let level = initialLevel;
  const levels: number[] = [];
  const fitted: number[] = [];
  let sse = 0;
  for (const y of series) {
    fitted.push(level);
    sse += (y - level) ** 2;
    level = alpha * y + (1 - alpha) * level;
    levels.push(level);
  }
  return { level: levels, fitted, sse };
}

/** Weight that simple exponential smoothing gives to the observation j steps back: alpha (1 - alpha)^j. */
export function exponentialWeights(alpha: number, count: number): number[] {
  return Array.from({ length: count }, (_, j) => alpha * (1 - alpha) ** j);
}

export interface HoltResult {
  level: number[];
  trend: number[];
  fitted: number[];
  sse: number;
  /** h-step forecasts from the end of the series, for h = 1..horizon. */
  forecast: number[];
}

/**
 * Holt's linear method, optionally damped:
 * l_t = alpha y_t + (1 - alpha)(l_{t-1} + phi b_{t-1}),
 * b_t = beta (l_t - l_{t-1}) + (1 - beta) phi b_{t-1},
 * forecast l_n + (phi + ... + phi^h) b_n. With phi = 1 it is Holt's method.
 */
export function holt(
  series: readonly number[],
  alpha: number,
  beta: number,
  horizon: number,
  phi = 1,
  initial?: { level: number; trend: number },
): HoltResult {
  // Without initial states, the first observation is the level and the first change the slope.
  let l = initial?.level ?? series[0] ?? 0;
  let b = initial?.trend ?? (series[1] ?? l) - l;
  const level: number[] = [];
  const trend: number[] = [];
  const fitted: number[] = [];
  let sse = 0;
  for (const y of series) {
    const f = l + phi * b;
    fitted.push(f);
    sse += (y - f) ** 2;
    const lNew = alpha * y + (1 - alpha) * (l + phi * b);
    b = beta * (lNew - l) + (1 - beta) * phi * b;
    l = lNew;
    level.push(l);
    trend.push(b);
  }
  const forecast: number[] = [];
  let damp = 0;
  for (let h = 1; h <= horizon; h += 1) {
    damp += phi ** h;
    forecast.push(l + damp * b);
  }
  return { level, trend, fitted, sse, forecast };
}

export type SeasonalForm = 'aditiva' | 'multiplicativa';

export interface HoltWintersResult extends HoltResult {
  seasonal: number[];
}

/**
 * Holt-Winters with additive or multiplicative seasonality of period m.
 * Initial level and trend come from the first two seasons, and the initial
 * seasonal indices from the first season relative to its mean.
 */
export function holtWinters(
  series: readonly number[],
  m: number,
  alpha: number,
  beta: number,
  gamma: number,
  form: SeasonalForm,
  horizon: number,
): HoltWintersResult {
  const first = series.slice(0, m);
  const second = series.slice(m, 2 * m);
  const mean1 = first.reduce((a, v) => a + v, 0) / m;
  const mean2 = second.length === m ? second.reduce((a, v) => a + v, 0) / m : mean1;
  let l = mean1;
  let b = (mean2 - mean1) / m;
  const s: number[] = first.map((v) => (form === 'aditiva' ? v - mean1 : v / mean1));
  const level: number[] = [];
  const trend: number[] = [];
  const seasonal: number[] = [];
  const fitted: number[] = [];
  let sse = 0;
  series.forEach((y, t) => {
    const st = s[t % m] ?? (form === 'aditiva' ? 0 : 1);
    const f = form === 'aditiva' ? l + b + st : (l + b) * st;
    fitted.push(f);
    sse += (y - f) ** 2;
    const lNew =
      form === 'aditiva'
        ? alpha * (y - st) + (1 - alpha) * (l + b)
        : alpha * (y / st) + (1 - alpha) * (l + b);
    const bNew = beta * (lNew - l) + (1 - beta) * b;
    s[t % m] =
      form === 'aditiva'
        ? gamma * (y - lNew) + (1 - gamma) * st
        : gamma * (y / lNew) + (1 - gamma) * st;
    l = lNew;
    b = bNew;
    level.push(l);
    trend.push(b);
    seasonal.push(s[t % m] ?? 0);
  });
  const n = series.length;
  const forecast = Array.from({ length: horizon }, (_, k) => {
    const h = k + 1;
    const st = s[(n + h - 1) % m] ?? (form === 'aditiva' ? 0 : 1);
    return form === 'aditiva' ? l + h * b + st : (l + h * b) * st;
  });
  return { level, trend, seasonal, fitted, sse, forecast };
}

/**
 * Hodrick-Prescott filter: the trend tau that minimizes
 * sum (y_t - tau_t)^2 + lambda sum (Delta^2 tau_t)^2, solved as
 * (I + lambda D'D) tau = y with D the second-difference matrix.
 */
export function hodrickPrescott(series: readonly number[], lambda: number): number[] {
  const n = series.length;
  if (n < 3) return [...series];
  const d = Array.from({ length: n - 2 }, (_, i) =>
    Array.from({ length: n }, (_, j) => (j === i ? 1 : j === i + 1 ? -2 : j === i + 2 ? 1 : 0)),
  );
  const dtd = multiply(transpose(d), d);
  const a = dtd.map((row, i) => row.map((v, j) => lambda * v + (i === j ? 1 : 0)));
  const inv = inverse(a);
  return inv ? multiplyVector(inv, [...series]) : [...series];
}

/**
 * Savitzky-Golay smoothing coefficients: weights of a local least-squares
 * polynomial of the given degree over a symmetric window of 2k + 1 points,
 * evaluated at the center.
 */
export function savitzkyGolayCoefficients(halfWindow: number, degree: number): number[] {
  const xs = Array.from({ length: 2 * halfWindow + 1 }, (_, i) => i - halfWindow);
  const v = xs.map((x) => Array.from({ length: degree + 1 }, (_, p) => x ** p));
  const vt = transpose(v);
  const inv = inverse(multiply(vt, v));
  if (!inv) return xs.map(() => 1 / xs.length);
  const hat = multiply(inv, vt);
  return hat[0] ?? [];
}

/** Savitzky-Golay filter; NaN at the ends where the window does not fit. */
export function savitzkyGolay(
  series: readonly number[],
  halfWindow: number,
  degree: number,
): number[] {
  const c = savitzkyGolayCoefficients(halfWindow, degree);
  return series.map((_, t) => {
    if (t - halfWindow < 0 || t + halfWindow >= series.length) return NaN;
    let s = 0;
    for (let j = -halfWindow; j <= halfWindow; j += 1)
      s += (c[j + halfWindow] ?? 0) * (series[t + j] ?? 0);
    return s;
  });
}
