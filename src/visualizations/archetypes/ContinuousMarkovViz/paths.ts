import type { Matrix } from '../../../lib/linalg/index.ts';
import type { Jump } from '../../../lib/stochastic/ctmc.ts';
import type { XY } from '../../core/svg/CurvePath.tsx';

/** Vertices of the path t -> X_t on [0, t] as a staircase, with the state index as height. */
export function pathPoints(jumps: readonly Jump[], t: number): XY[] {
  const points: XY[] = [];
  for (const jump of jumps) {
    if (jump.time > t) break;
    points.push({ x: jump.time, y: jump.state });
  }
  const last = points[points.length - 1];
  if (last) points.push({ x: t, y: last.y });
  return points;
}

/** Index of the jump in force at time t. */
export function jumpIndexAt(jumps: readonly Jump[], t: number): number {
  let index = 0;
  while (index + 1 < jumps.length && (jumps[index + 1]?.time ?? Infinity) <= t) index += 1;
  return index;
}

/** Edge labels of a generator: the rate q_ij on each arrow instead of a probability. */
export function rateLabel(generator: Matrix) {
  return (from: number, to: number) => {
    const rate = generator[from]?.[to] ?? 0;
    return rate > 0 ? { label: rate.toFixed(2).replace(/\.?0+$/, '') } : null;
  };
}
