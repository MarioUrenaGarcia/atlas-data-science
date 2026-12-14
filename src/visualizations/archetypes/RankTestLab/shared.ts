import type { Random } from '../../../lib/random/index.ts';
import type { SHAPES } from './schema.ts';

export type Shape = (typeof SHAPES)[number];

export const SHAPE_OPTIONS: { value: Shape; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'exponencial', label: 'Exponencial (sesgada)' },
  { value: 'cauchy', label: 'Cauchy (colas pesadas)' },
  { value: 'contaminada', label: 'Normal con 10 % de atípicos' },
];

export const SHAPE_NAMES: Record<Shape, string> = Object.fromEntries(
  SHAPE_OPTIONS.map((o) => [o.value, o.label.toLowerCase()]),
) as Record<Shape, string>;

/**
 * One draw with median `center` and spread comparable to a standard deviation
 * `scale`. Every shape is centred at its median so that a shift moves the
 * whole distribution, which is the alternative that rank tests detect.
 */
export function draw(g: Random, shape: Shape, center: number, scale: number): number {
  switch (shape) {
    case 'normal':
      return center + scale * g.normal(0, 1);
    case 'exponencial':
      // The median of Exp(1) is log 2.
      return center + scale * (g.exponential(1) - Math.LN2);
    case 'cauchy':
      return center + scale * Math.tan(Math.PI * (g.uniform() - 0.5));
    case 'contaminada':
      return center + scale * g.normal(0, g.uniform() < 0.1 ? 5 : 1);
  }
}

export function drawSample(
  g: Random,
  n: number,
  shape: Shape,
  center: number,
  scale: number,
): number[] {
  return Array.from({ length: n }, () => draw(g, shape, center, scale));
}

/** Indices that sort the values from smallest to largest (stable for ties). */
export function sortOrder(values: readonly number[]): number[] {
  return values
    .map((_, i) => i)
    .sort((a, b) => (values[a] as number) - (values[b] as number) || a - b);
}
