import { normal } from '../distributions/continuous.ts';

export type BenchmarkMethod = 'ingenuo' | 'ingenuo-estacional' | 'deriva' | 'media';

/**
 * Benchmark forecasts for h = 1..horizon: last value, value of the same
 * season one cycle back, straight line through the first and last values,
 * or the historical mean.
 */
export function benchmarkForecast(
  series: readonly number[],
  method: BenchmarkMethod,
  horizon: number,
  m = 1,
): number[] {
  const n = series.length;
  const last = series[n - 1] ?? 0;
  return Array.from({ length: horizon }, (_, k) => {
    const h = k + 1;
    if (method === 'ingenuo') return last;
    if (method === 'ingenuo-estacional') {
      const back = n - m + ((h - 1) % m);
      return series[back] ?? last;
    }
    if (method === 'deriva') return last + (h * (last - (series[0] ?? last))) / Math.max(1, n - 1);
    return series.reduce((a, v) => a + v, 0) / n;
  });
}

/** Standard deviation of the h-step naive forecast error under a random walk: sigma sqrt(h). */
export function naiveForecastSd(residualSd: number, h: number): number {
  return residualSd * Math.sqrt(h);
}

/** Central prediction interval mean +- z sd for the given coverage. */
export function predictionInterval(mean: number, sd: number, coverage: number): [number, number] {
  const z = normal().quantile(0.5 + coverage / 2);
  return [mean - z * sd, mean + z * sd];
}

export interface ForecastMetrics {
  mae: number;
  rmse: number;
  mape: number;
  smape: number;
}

/** Point forecast accuracy; MAPE and sMAPE are in percent. */
export function forecastMetrics(
  actual: readonly number[],
  forecast: readonly number[],
): ForecastMetrics {
  const n = actual.length;
  let ae = 0;
  let se = 0;
  let pe = 0;
  let spe = 0;
  actual.forEach((y, i) => {
    const f = forecast[i] ?? 0;
    const e = y - f;
    ae += Math.abs(e);
    se += e * e;
    pe += Math.abs(e / y);
    spe += (2 * Math.abs(e)) / (Math.abs(y) + Math.abs(f));
  });
  return { mae: ae / n, rmse: Math.sqrt(se / n), mape: (100 * pe) / n, smape: (100 * spe) / n };
}

/**
 * Mean absolute scaled error: MAE of the forecast divided by the in-sample
 * MAE of the seasonal naive method with period m on the training data.
 */
export function mase(
  actual: readonly number[],
  forecast: readonly number[],
  training: readonly number[],
  m = 1,
): number {
  let scale = 0;
  for (let t = m; t < training.length; t += 1)
    scale += Math.abs((training[t] ?? 0) - (training[t - m] ?? 0));
  scale /= Math.max(1, training.length - m);
  const mae = actual.reduce((a, y, i) => a + Math.abs(y - (forecast[i] ?? 0)), 0) / actual.length;
  return mae / scale;
}

/** Pinball loss of quantile forecast q at level tau: tau (y - q) if y >= q, (1 - tau)(q - y) otherwise. */
export function pinballLoss(y: number, q: number, tau: number): number {
  return y >= q ? tau * (y - q) : (1 - tau) * (q - y);
}

/** CRPS of a normal forecast N(mu, sigma^2) at observation y (closed form). */
export function crpsNormal(y: number, mu: number, sigma: number): number {
  const z = (y - mu) / sigma;
  const n = normal();
  return sigma * (z * (2 * n.cdf(z) - 1) + 2 * n.pdf(z) - 1 / Math.sqrt(Math.PI));
}

/** CRPS of an ensemble forecast: mean |X - y| - (1/2) mean |X - X'|. */
export function crpsEnsemble(y: number, members: readonly number[]): number {
  const m = members.length;
  let a = 0;
  for (const x of members) a += Math.abs(x - y);
  let b = 0;
  for (const x of members) for (const w of members) b += Math.abs(x - w);
  return a / m - b / (2 * m * m);
}

export interface RollingOriginFold {
  /** Number of observations used to fit. */
  trainEnd: number;
  /** Indices forecast in this fold. */
  test: number[];
}

/**
 * Rolling-origin (time series cross-validation) folds: train on the first
 * trainEnd observations and forecast the next `horizon`, moving the origin
 * forward by `step`. With `window`, the training set has fixed length.
 */
export function rollingOrigin(
  n: number,
  initial: number,
  horizon: number,
  step = 1,
  window?: number,
): (RollingOriginFold & { trainStart: number })[] {
  const folds: (RollingOriginFold & { trainStart: number })[] = [];
  for (let end = initial; end + horizon <= n; end += step) {
    folds.push({
      trainStart: window ? Math.max(0, end - window) : 0,
      trainEnd: end,
      test: Array.from({ length: horizon }, (_, k) => end + k),
    });
  }
  return folds;
}

/**
 * Croston's method for intermittent demand: exponential smoothing of the
 * nonzero sizes and of the intervals between them; the forecast per period
 * is size / interval.
 */
export function croston(
  series: readonly number[],
  alpha: number,
): { size: number; interval: number; forecast: number } {
  let size = NaN;
  let interval = NaN;
  let gap = 1;
  for (const y of series) {
    if (y > 0) {
      if (Number.isNaN(size)) {
        size = y;
        interval = gap;
      } else {
        size = alpha * y + (1 - alpha) * size;
        interval = alpha * gap + (1 - alpha) * interval;
      }
      gap = 1;
    } else {
      gap += 1;
    }
  }
  return { size, interval, forecast: size / interval };
}

/** Weighted combination of forecasts; equal weights by default. */
export function combineForecasts(
  forecasts: readonly (readonly number[])[],
  weights?: readonly number[],
): number[] {
  const k = forecasts.length;
  const w = weights ?? forecasts.map(() => 1 / k);
  const h = forecasts[0]?.length ?? 0;
  return Array.from({ length: h }, (_, i) =>
    forecasts.reduce((a, f, j) => a + (w[j] ?? 0) * (f[i] ?? 0), 0),
  );
}

/** Design matrix of lag features y_{t-1..t-p} and target y_t for supervised learning. */
export function lagFeatures(series: readonly number[], p: number): { x: number[][]; y: number[] } {
  const x: number[][] = [];
  const y: number[] = [];
  for (let t = p; t < series.length; t += 1) {
    x.push(Array.from({ length: p }, (_, j) => series[t - j - 1] ?? 0));
    y.push(series[t] ?? 0);
  }
  return { x, y };
}

/** Rolling-window mean of the previous w values, excluding the current one to avoid leakage. */
export function rollingMeanFeature(series: readonly number[], w: number): number[] {
  return series.map((_, t) => {
    if (t < w) return NaN;
    let s = 0;
    for (let j = t - w; j < t; j += 1) s += series[j] ?? 0;
    return s / w;
  });
}

/** Bottom-up reconciliation: totals are the sums of the bottom-level forecasts. */
export function bottomUp(bottom: readonly (readonly number[])[]): number[] {
  const h = bottom[0]?.length ?? 0;
  return Array.from({ length: h }, (_, i) => bottom.reduce((a, b) => a + (b[i] ?? 0), 0));
}

/**
 * OLS reconciliation of one total and its k children: adjusts base forecasts
 * so that children add up to the total, distributing the discrepancy
 * equally among the k + 1 series.
 */
export function reconcileOls(
  total: number,
  children: readonly number[],
): { total: number; children: number[] } {
  const k = children.length;
  const gap = total - children.reduce((a, b) => a + b, 0);
  const adj = gap / (k + 1);
  const newChildren = children.map((c) => c + adj);
  return { total: newChildren.reduce((a, b) => a + b, 0), children: newChildren };
}

export interface DtwResult {
  distance: number;
  /** Matched index pairs from the start to the end. */
  path: [number, number][];
}

/** Dynamic time warping distance with absolute cost and the optimal alignment path. */
export function dtw(a: readonly number[], b: readonly number[], window = Infinity): DtwResult {
  const n = a.length;
  const m = b.length;
  const d = Array.from({ length: n + 1 }, () => Array.from({ length: m + 1 }, () => Infinity));
  (d[0] as number[])[0] = 0;
  for (let i = 1; i <= n; i += 1) {
    for (let j = Math.max(1, i - window); j <= Math.min(m, i + window); j += 1) {
      const cost = Math.abs((a[i - 1] ?? 0) - (b[j - 1] ?? 0));
      (d[i] as number[])[j] =
        cost +
        Math.min(
          d[i - 1]?.[j] ?? Infinity,
          d[i]?.[j - 1] ?? Infinity,
          d[i - 1]?.[j - 1] ?? Infinity,
        );
    }
  }
  const path: [number, number][] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    const diag = d[i - 1]?.[j - 1] ?? Infinity;
    const up = d[i - 1]?.[j] ?? Infinity;
    const left = d[i]?.[j - 1] ?? Infinity;
    if (diag <= up && diag <= left) {
      i -= 1;
      j -= 1;
    } else if (up <= left) i -= 1;
    else j -= 1;
  }
  return { distance: d[n]?.[m] ?? Infinity, path: path.reverse() };
}

/** Linear interpolation of missing values (NaN) between observed neighbors; ends take the nearest value. */
export function interpolateMissing(series: readonly number[]): number[] {
  const out = [...series];
  const known = out.map((v, i) => (Number.isFinite(v) ? i : -1)).filter((i) => i >= 0);
  if (known.length === 0) return out;
  out.forEach((v, i) => {
    if (Number.isFinite(v)) return;
    const prev = [...known].reverse().find((k) => k < i);
    const next = known.find((k) => k > i);
    if (prev === undefined) out[i] = series[next ?? 0] ?? 0;
    else if (next === undefined) out[i] = series[prev] ?? 0;
    else {
      const w = (i - prev) / (next - prev);
      out[i] = (series[prev] ?? 0) * (1 - w) + (series[next] ?? 0) * w;
    }
  });
  return out;
}

/** Last observation carried forward. */
export function locf(series: readonly number[]): number[] {
  let last = NaN;
  return series.map((v) => {
    if (Number.isFinite(v)) last = v;
    return last;
  });
}
