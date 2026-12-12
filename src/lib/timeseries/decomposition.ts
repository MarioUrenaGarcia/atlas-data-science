import { mean } from '../stats/index.ts';

/** Trailing simple moving average of width k; NaN where the window is incomplete. */
export function movingAverage(series: readonly number[], k: number): number[] {
  return series.map((_, t) => {
    if (t < k - 1) return NaN;
    let s = 0;
    for (let j = t - k + 1; j <= t; j += 1) s += series[j] ?? 0;
    return s / k;
  });
}

/**
 * Centered moving average of order m. For odd m it averages m values around
 * t; for even m it is the 2 x m average, with half weight on both ends, so
 * the window stays centered. NaN where the window does not fit.
 */
export function centeredMovingAverage(series: readonly number[], m: number): number[] {
  const n = series.length;
  const half = Math.floor(m / 2);
  return series.map((_, t) => {
    if (t - half < 0 || t + half >= n) return NaN;
    if (m % 2 === 1) {
      let s = 0;
      for (let j = t - half; j <= t + half; j += 1) s += series[j] ?? 0;
      return s / m;
    }
    let s = 0.5 * ((series[t - half] ?? 0) + (series[t + half] ?? 0));
    for (let j = t - half + 1; j <= t + half - 1; j += 1) s += series[j] ?? 0;
    return s / m;
  });
}

export type DecompositionType = 'aditiva' | 'multiplicativa';

export interface Decomposition {
  trend: number[];
  /** Seasonal component repeated over the whole series. */
  seasonal: number[];
  remainder: number[];
  /** One seasonal index per position in the cycle. */
  indices: number[];
}

/**
 * Classical decomposition: trend by centered moving average, seasonal
 * indices by averaging the detrended values of each season and centering
 * them (sum zero for additive, mean one for multiplicative), remainder by
 * what is left.
 */
export function classicalDecomposition(
  series: readonly number[],
  m: number,
  type: DecompositionType,
): Decomposition {
  const trend = centeredMovingAverage(series, m);
  const detrended = series.map((v, t) => {
    const tr = trend[t] ?? NaN;
    return type === 'aditiva' ? v - tr : v / tr;
  });
  const raw = Array.from({ length: m }, (_, s) =>
    mean(detrended.filter((v, t) => t % m === s && Number.isFinite(v))),
  );
  const center = mean(raw);
  const indices = raw.map((v) => (type === 'aditiva' ? v - center : v / center));
  const seasonal = series.map((_, t) => indices[t % m] ?? 0);
  const remainder = series.map((v, t) => {
    const tr = trend[t] ?? NaN;
    const s = seasonal[t] ?? 0;
    return type === 'aditiva' ? v - tr - s : v / (tr * s);
  });
  return { trend, seasonal, remainder, indices };
}

/**
 * Local linear regression (loess of degree 1) with tricube weights,
 * evaluated at position x using the q nearest points of (xs, ys).
 */
export function loessAt(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
  q: number,
  weights?: readonly number[],
): number {
  const n = xs.length;
  if (n === 0) return NaN;
  const k = Math.min(n, Math.max(2, q));
  const distances = xs.map((v) => Math.abs(v - x)).sort((a, b) => a - b);
  let h = distances[k - 1] ?? 0;
  // A neighborhood wider than the data widens the bandwidth proportionally, as in Cleveland's loess.
  if (q > n) h += (q - n) / 2;
  if (h <= 0) h = 1;
  let sw = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i += 1) {
    const u = Math.abs((xs[i] ?? 0) - x) / h;
    if (u >= 1) continue;
    const w = (1 - u ** 3) ** 3 * (weights?.[i] ?? 1);
    const xi = xs[i] ?? 0;
    const yi = ys[i] ?? 0;
    sw += w;
    sx += w * xi;
    sy += w * yi;
    sxx += w * xi * xi;
    sxy += w * xi * yi;
  }
  // When robustness weights zero out the whole neighborhood, fall back to the plain fit.
  if (sw === 0) return weights ? loessAt(xs, ys, x, q) : NaN;
  const mx = sx / sw;
  const my = sy / sw;
  const vxx = sxx / sw - mx * mx;
  if (vxx <= 1e-12) return my;
  const slope = (sxy / sw - mx * my) / vxx;
  return my + slope * (x - mx);
}

function loessSmooth(ys: readonly number[], q: number, weights?: readonly number[]): number[] {
  const xs = ys.map((_, i) => i);
  return xs.map((x) => loessAt(xs, ys, x, q, weights));
}

function nextOdd(v: number): number {
  const r = Math.max(3, Math.round(v));
  return r % 2 === 0 ? r + 1 : r;
}

export interface StlOptions {
  /** Span of the loess that smooths each cycle-subseries, in cycles (odd, at least 7). */
  seasonalWindow?: number;
  /** Span of the trend loess, in observations (odd). */
  trendWindow?: number;
  innerIterations?: number;
  /** Robustness passes that downweight large remainders. */
  outerIterations?: number;
}

/**
 * STL (seasonal and trend decomposition using loess, Cleveland et al. 1990):
 * the inner loop alternates between smoothing each cycle-subseries of the
 * detrended series, removing its low-frequency part, and smoothing the
 * deseasonalized series to get the trend. The outer loop computes bisquare
 * robustness weights from the remainder.
 */
export function stl(series: readonly number[], m: number, options: StlOptions = {}): Decomposition {
  const n = series.length;
  const ns = nextOdd(options.seasonalWindow ?? 7);
  const nt = nextOdd(options.trendWindow ?? (1.5 * m) / (1 - 1.5 / ns));
  const nl = nextOdd(m + 1);
  const inner = options.innerIterations ?? 2;
  const outer = options.outerIterations ?? 0;
  let trend = Array.from({ length: n }, () => 0);
  let seasonal = Array.from({ length: n }, () => 0);
  let robust = Array.from({ length: n }, () => 1);
  for (let o = 0; o <= outer; o += 1) {
    for (let it = 0; it < inner; it += 1) {
      const detrended = series.map((v, t) => v - (trend[t] ?? 0));
      // Cycle-subseries smoothing, extended one period on each side.
      const cycle = Array.from({ length: n + 2 * m }, () => 0);
      for (let s = 0; s < m; s += 1) {
        const idx: number[] = [];
        for (let t = s; t < n; t += m) idx.push(t);
        const xs = idx.map((_, j) => j);
        const ys = idx.map((t) => detrended[t] ?? 0);
        const ws = idx.map((t) => robust[t] ?? 1);
        for (let j = -1; j <= idx.length; j += 1) {
          const pos = s + j * m + m;
          if (pos >= 0 && pos < cycle.length) cycle[pos] = loessAt(xs, ys, j, ns, ws);
        }
      }
      // Low-pass filter: moving averages of m, m and 3, then a loess.
      const ma1 = movingAverage(cycle, m).slice(m - 1);
      const ma2 = movingAverage(ma1, m).slice(m - 1);
      const ma3 = movingAverage(ma2, 3).slice(2);
      const low = loessSmooth(ma3, nl);
      seasonal = Array.from({ length: n }, (_, t) => (cycle[t + m] ?? 0) - (low[t] ?? 0));
      const deseasonalized = series.map((v, t) => v - (seasonal[t] ?? 0));
      trend = loessSmooth(deseasonalized, nt, robust);
    }
    if (o < outer) {
      const residual = series.map((v, t) => Math.abs(v - (trend[t] ?? 0) - (seasonal[t] ?? 0)));
      const sortedRes = [...residual].sort((a, b) => a - b);
      const h = 6 * (sortedRes[Math.floor(n / 2)] ?? 0);
      robust = residual.map((r) => (h === 0 ? 1 : r / h < 1 ? (1 - (r / h) ** 2) ** 2 : 0));
    }
  }
  const remainder = series.map((v, t) => v - (trend[t] ?? 0) - (seasonal[t] ?? 0));
  const indices = Array.from({ length: m }, (_, s) => mean(seasonal.filter((_, t) => t % m === s)));
  return { trend, seasonal, remainder, indices };
}
