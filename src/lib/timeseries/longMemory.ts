import type { Random } from '../random/index.ts';

/**
 * Autocorrelations of ARFIMA(0, d, 0) at lags 0..maxLag, from the recursion
 * rho(h) = rho(h - 1) (h - 1 + d) / (h - d), valid for -0.5 < d < 0.5.
 */
export function arfimaAcf(d: number, maxLag: number): number[] {
  const rho = [1];
  for (let h = 1; h <= maxLag; h += 1) rho.push((rho[h - 1] ?? 0) * ((h - 1 + d) / (h - d)));
  return rho;
}

/** Weights pi_k of (1 - B)^d = sum pi_k B^k: pi_0 = 1, pi_k = pi_{k-1} (k - 1 - d) / k. */
export function fractionalDifferenceWeights(d: number, count: number): number[] {
  const w = [1];
  for (let k = 1; k < count; k += 1) w.push((w[k - 1] ?? 0) * ((k - 1 - d) / k));
  return w;
}

/**
 * ARFIMA(0, d, 0) by its MA(infinity) representation truncated at `terms`:
 * y_t = sum psi_j e_{t-j}, psi_0 = 1, psi_j = psi_{j-1} (j - 1 + d) / j.
 */
export function simulateArfima(d: number, n: number, random: Random, terms = 1000): number[] {
  const psi = [1];
  for (let j = 1; j < terms; j += 1) psi.push((psi[j - 1] ?? 0) * ((j - 1 + d) / j));
  const e = Array.from({ length: n + terms }, () => random.normal(0, 1));
  return Array.from({ length: n }, (_, t) => {
    let s = 0;
    for (let j = 0; j < terms; j += 1) s += (psi[j] ?? 0) * (e[t + terms - j] ?? 0);
    return s;
  });
}

/** Rescaled range R/S of one window: range of the cumulative deviations over the standard deviation. */
export function rescaledRange(window: readonly number[]): number {
  const n = window.length;
  const mean = window.reduce((a, b) => a + b, 0) / n;
  let z = 0;
  let max = 0;
  let min = 0;
  let ss = 0;
  for (const v of window) {
    z += v - mean;
    max = Math.max(max, z);
    min = Math.min(min, z);
    ss += (v - mean) ** 2;
  }
  const s = Math.sqrt(ss / n);
  return s === 0 ? 0 : (max - min) / s;
}

export interface HurstEstimate {
  sizes: number[];
  /** Average R/S over the non-overlapping windows of each size. */
  rs: number[];
  /** Slope of log(R/S) on log(size). */
  hurst: number;
}

/** Hurst exponent by rescaled range: average R/S for each window size and the log-log slope. */
export function hurstExponent(series: readonly number[], sizes: readonly number[]): HurstEstimate {
  const rs = sizes.map((size) => {
    const count = Math.floor(series.length / size);
    let total = 0;
    for (let k = 0; k < count; k += 1)
      total += rescaledRange(series.slice(k * size, (k + 1) * size));
    return count > 0 ? total / count : Number.NaN;
  });
  const xs = sizes.map((s) => Math.log(s));
  const ys = rs.map((v) => Math.log(v));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * ((ys[i] ?? 0) - my);
    den += (x - mx) ** 2;
  });
  return { sizes: [...sizes], rs, hurst: num / den };
}

export interface StepwiseStep {
  p: number;
  q: number;
  /** The model fitted at this step became the current one. */
  accepted: boolean;
}

/**
 * Stepwise search over a grid of criteria (grid[p][q], NaN when not fitted),
 * in the spirit of Hyndman and Khandakar: start from (0,0), (1,0), (0,1) and
 * (2,2), move to the best neighbor (p or q changed by one, or both) while it
 * improves, and stop when no neighbor does.
 */
export function stepwiseSearch(grid: readonly (readonly number[])[]): {
  steps: StepwiseStep[];
  best: { p: number; q: number };
} {
  const maxP = grid.length - 1;
  const maxQ = (grid[0]?.length ?? 1) - 1;
  const value = (p: number, q: number) => grid[p]?.[q] ?? Number.NaN;
  const seen = new Set<string>();
  const steps: StepwiseStep[] = [];
  let best = { p: 0, q: 0 };
  let bestValue = Infinity;
  const visit = (p: number, q: number) => {
    if (p < 0 || q < 0 || p > maxP || q > maxQ) return false;
    const key = `${p},${q}`;
    if (seen.has(key)) return false;
    seen.add(key);
    const v = value(p, q);
    const accepted = Number.isFinite(v) && v < bestValue;
    steps.push({ p, q, accepted });
    if (accepted) {
      bestValue = v;
      best = { p, q };
    }
    return accepted;
  };
  for (const [p, q] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [2, 2],
  ] as const)
    visit(p, q);
  let improved = true;
  while (improved) {
    improved = false;
    const { p, q } = best;
    for (const [dp, dq] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
    ] as const)
      if (visit(p + dp, q + dq)) improved = true;
  }
  return { steps, best };
}
