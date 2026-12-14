import type { ContinuousDistribution } from '../../../lib/distributions/types.ts';
import { formatNumber } from '../../../lib/format/number.ts';

export const LEVEL = 0.95;
const TAIL = (1 - LEVEL) / 2;
/** Points per curve when the vertical range is estimated. */
const PROBE = 160;
const HEADROOM = 1.12;
/** Probability left outside the plotted range on each side. */
const RANGE_TAIL = 0.002;
const RANGE_PAD = 0.06;

/** Measurements keep one decimal even when it is zero, so 504.0 does not read as an integer. */
export const f1 = (value: number) => value.toFixed(1);
export const f2 = (value: number) => formatNumber(value, 2);
export const f3 = (value: number) => formatNumber(value, 3);
/** Hyperparameters are often integers; halves and other values keep two decimals. */
export const fHyper = (value: number) =>
  Number.isInteger(value) ? String(value) : formatNumber(value, 2);

export function centralInterval(d: ContinuousDistribution): [number, number] {
  return [d.quantile(TAIL), d.quantile(1 - TAIL)];
}

/** Range that holds almost all the mass of every distribution, padded a little. */
export function sharedRange(
  distributions: readonly ContinuousDistribution[],
  bounds: [number, number] = [-Infinity, Infinity],
): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const d of distributions) {
    lo = Math.min(lo, d.quantile(RANGE_TAIL));
    hi = Math.max(hi, d.quantile(1 - RANGE_TAIL));
  }
  const pad = (hi - lo) * RANGE_PAD;
  return [Math.max(bounds[0], lo - pad), Math.min(bounds[1], hi + pad)];
}

/** Upper limit of the density axis that fits every function on the range. */
export function densityTop(
  functions: readonly ((x: number) => number)[],
  range: [number, number],
): number {
  let top = 0;
  for (const f of functions) {
    for (let i = 0; i <= PROBE; i += 1) {
      const value = f(range[0] + ((range[1] - range[0]) * i) / PROBE);
      if (Number.isFinite(value)) top = Math.max(top, value);
    }
  }
  return top * HEADROOM;
}

/** Polygon under a density between two limits, in data coordinates. */
export function areaPoints(
  f: (x: number) => number,
  from: number,
  to: number,
  samples = 120,
): { x: number; y: number }[] {
  const points = [{ x: from, y: 0 }];
  for (let i = 0; i <= samples; i += 1) {
    const x = from + ((to - from) * i) / samples;
    points.push({ x, y: f(x) });
  }
  points.push({ x: to, y: 0 });
  return points;
}

/** Playback speed that keeps a full run to a few seconds. */
export function stepRate(count: number): number {
  const TARGET_SECONDS = 8;
  const MIN_RATE = 1;
  return Math.max(MIN_RATE, count / TARGET_SECONDS);
}
