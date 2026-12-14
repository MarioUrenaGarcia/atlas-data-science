import { beta } from '../../../lib/distributions/index.ts';
import { logChoose } from '../../../lib/distributions/special.ts';
import { formatNumber } from '../../../lib/format/number.ts';

/** Points on (0, 1) where densities are evaluated; the ends are skipped because Beta(a < 1) diverges there. */
const GRID_SIZE = 241;
const EDGE = 0.004;
export const GRID: readonly number[] = Array.from(
  { length: GRID_SIZE },
  (_, i) => EDGE + ((1 - 2 * EDGE) * i) / (GRID_SIZE - 1),
);

export const CREDIBLE_LEVEL = 0.95;
export const Z_95 = 1.959963984540054;
const HEADROOM = 1.1;

export interface BetaState {
  a: number;
  b: number;
}

export const f3 = (value: number) => formatNumber(value, 3);
export const f2 = (value: number) => formatNumber(value, 2);
/** Shape parameters can be halves (Jeffreys prior); integers print without decimals. */
export const fShape = (value: number) => formatNumber(value, Number.isInteger(value) ? 0 : 1);
export const betaTex = (s: BetaState) => `\\operatorname{Beta}(${fShape(s.a)},\\ ${fShape(s.b)})`;
export const betaText = (s: BetaState) => `Beta(${fShape(s.a)}, ${fShape(s.b)})`;

export const betaMean = (s: BetaState) => s.a / (s.a + s.b);
export const betaSd = (s: BetaState) =>
  Math.sqrt((s.a * s.b) / ((s.a + s.b) ** 2 * (s.a + s.b + 1)));

export function centralInterval(s: BetaState): [number, number] {
  const d = beta(s.a, s.b);
  const tail = (1 - CREDIBLE_LEVEL) / 2;
  return [d.quantile(tail), d.quantile(1 - tail)];
}

export function densityPoints(s: BetaState): { x: number; y: number }[] {
  const d = beta(s.a, s.b);
  return GRID.map((x) => ({ x, y: d.pdf(x) }));
}

/** Upper limit for the density axis that fits every curve. */
export function densityLimit(curves: readonly (readonly { y: number }[])[]): number {
  let top = 0;
  for (const curve of curves) for (const point of curve) top = Math.max(top, point.y);
  return Math.max(1, top) * HEADROOM;
}

/**
 * Successes among the first k of n trials when x of them succeeded. The
 * successes are spread evenly so that every partial count keeps the final
 * proportion as closely as possible and k = n gives exactly x.
 */
export function successesAfter(k: number, n: number, x: number): number {
  return n === 0 ? 0 : Math.round((k * x) / n);
}

/** Binomial likelihood C(n, x) p^x (1 - p)^(n - x). */
export function binomialLikelihood(p: number, x: number, n: number): number {
  if (p <= 0) return x === 0 ? 1 : 0;
  if (p >= 1) return x === n ? 1 : 0;
  return Math.exp(logChoose(n, x) + x * Math.log(p) + (n - x) * Math.log(1 - p));
}

/** Playback speed that keeps long runs of data to a few seconds. */
export function stepRate(count: number): number {
  const TARGET_SECONDS = 6;
  const MIN_RATE = 2;
  return Math.max(MIN_RATE, count / TARGET_SECONDS);
}

/** Values of p where the accessible data tables report densities. */
export const TABLE_POINTS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];
