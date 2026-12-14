import { Random } from '../../../lib/random/index.ts';
import { simulateGarch } from '../../../lib/timeseries/index.ts';

/** Daily returns in percent: GARCH(1,1) scaled to a target standard deviation, or independent normal noise. */
export function percentReturns(
  n: number,
  sd: number,
  seed: number,
  clustered: boolean,
  alpha = 0.1,
  beta = 0.88,
): number[] {
  const random = new Random(seed);
  if (!clustered) return Array.from({ length: n }, () => sd * random.normal());
  const omega = 1 - alpha - beta;
  return simulateGarch({ omega, alpha: [alpha], beta: [beta] }, n, random).returns.map(
    (r) => sd * r,
  );
}

export function standardDeviation(values: readonly number[]): number {
  const m = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  return Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, values.length));
}

/** Histogram densities over [start, start + bins * width). */
export function densities(
  values: readonly number[],
  start: number,
  width: number,
  bins: number,
): number[] {
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of values) {
    const b = Math.floor((v - start) / width);
    if (b >= 0 && b < bins) counts[b] = (counts[b] ?? 0) + 1;
  }
  return counts.map((c) => c / (values.length * width));
}
