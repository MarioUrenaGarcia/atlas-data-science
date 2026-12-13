import type { Random } from '../../../lib/random/index.ts';

export interface Pair {
  x: number;
  y: number;
}

export const DEFAULT_NAMES = { x: 'variable explicativa x', y: 'respuesta y' };

/** Points of the frontmatter as pairs. */
export function toPairs(points: readonly (readonly [number, number])[] | undefined): Pair[] {
  return (points ?? []).map(([x, y]) => ({ x, y }));
}

/**
 * Data from the line y = b0 + b1 x with normal errors at equally spaced x
 * values in [xMin, xMax], the generating process of the simulated modes.
 */
export function simulateLine(random: Random, n: number, b0: number, b1: number, sigma: number, xMin = 0, xMax = 10): Pair[] {
  return Array.from({ length: n }, (_, i) => {
    const x = n === 1 ? (xMin + xMax) / 2 : xMin + ((xMax - xMin) * i) / (n - 1);
    return { x, y: b0 + b1 * x + random.normal(0, sigma) };
  });
}

/** Domain of the values with a margin of `pad` times their range on each side. */
export function paddedDomain(values: readonly number[], pad = 0.12, include?: number): [number, number] {
  const all = include === undefined ? values : [...values, include];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  return [min - pad * span, max + pad * span];
}

/** Slider bounds on the grid of the step, so values such as 24 or 0.5 are reachable exactly. */
export function alignedRange(min: number, max: number, step: number): [number, number] {
  return [Math.floor(min / step) * step, Math.ceil(max / step) * step];
}

export interface LineFit {
  intercept: number;
  slope: number;
}

/** Closed form least squares line; null when every x is the same. */
export function leastSquares(pairs: readonly Pair[]): LineFit | null {
  const n = pairs.length;
  if (n < 2) return null;
  const mx = pairs.reduce((s, p) => s + p.x, 0) / n;
  const my = pairs.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of pairs) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  return { intercept: my - slope * mx, slope };
}

export function sumOfSquares(pairs: readonly Pair[], line: LineFit): number {
  return pairs.reduce((s, p) => s + (p.y - line.intercept - line.slope * p.x) ** 2, 0);
}
