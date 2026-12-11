import { ticks } from 'd3-array';
import { formatNumber } from '../../../lib/format/number.ts';

export type Vec3 = readonly [number, number, number];

/**
 * One data axis of a 3D chart. The name says what the axis measures in the
 * story ("estatura (cm)"), so every 3D view keeps numbers and names on its
 * axes like the 2D charts do.
 */
export interface AxisDef {
  name: string;
  min: number;
  max: number;
  /** Approximate number of numbered ticks. */
  ticks?: number;
  format?: (value: number) => string;
}

/** Linear map between a data interval and a world interval, with its inverse. */
export interface LinearMap {
  (value: number): number;
  invert: (world: number) => number;
}

export function linearMap(d0: number, d1: number, w0: number, w1: number): LinearMap {
  const span = d1 - d0 || 1;
  const map = ((value: number) => w0 + ((value - d0) / span) * (w1 - w0)) as LinearMap;
  map.invert = (world: number) => d0 + ((world - w0) / (w1 - w0 || 1)) * span;
  return map;
}

/**
 * Size of the box that holds every chart, in world units. Charts share it
 * so the camera presets, label sizes and lighting work for all of them.
 */
export const WORLD = { halfWidth: 3, halfDepth: 3, height: 2.6 } as const;

/** Data to world maps for a chart box: x to the right, y to the back and z up. */
export interface BoxMaps {
  x: LinearMap;
  y: LinearMap;
  z: LinearMap;
}

export function boxMaps(x: AxisDef, y: AxisDef, z: AxisDef): BoxMaps {
  return {
    x: linearMap(x.min, x.max, -WORLD.halfWidth, WORLD.halfWidth),
    y: linearMap(y.min, y.max, -WORLD.halfDepth, WORLD.halfDepth),
    z: linearMap(z.min, z.max, 0, WORLD.height),
  };
}

const DEFAULT_TICKS = 5;

/** Round tick values inside the axis range. */
export function axisTicks(axis: AxisDef): number[] {
  return ticks(axis.min, axis.max, axis.ticks ?? DEFAULT_TICKS).filter(
    (value) => value >= axis.min - 1e-9 && value <= axis.max + 1e-9,
  );
}

/** Tick text with the fewest decimals that still tells neighboring ticks apart. */
export function tickText(axis: AxisDef, value: number): string {
  if (axis.format) return axis.format(value);
  const values = axisTicks(axis);
  const step = values.length > 1 ? Math.abs((values[1] ?? 0) - (values[0] ?? 0)) : 1;
  const digits = Math.max(0, Math.min(4, Math.ceil(-Math.log10(step) - 1e-9)));
  return formatNumber(value, digits);
}
