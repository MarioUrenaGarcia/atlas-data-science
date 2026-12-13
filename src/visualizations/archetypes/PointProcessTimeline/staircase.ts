import type { XY } from '../../core/svg/CurvePath.tsx';

/** Vertices of the counting path N(s) for s in [0, t], to be drawn as a step curve. */
export function staircase(times: readonly number[], t: number, start = 0): XY[] {
  const points: XY[] = [{ x: start, y: 0 }];
  let count = 0;
  for (const time of times) {
    if (time > t) break;
    if (time < start) continue;
    count += 1;
    points.push({ x: time, y: count });
  }
  points.push({ x: t, y: count });
  return points;
}

/** Points of y = f(x) on a uniform grid of [a, b]. */
export function curvePoints(f: (x: number) => number, a: number, b: number, count = 160): XY[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = a + ((b - a) * i) / count;
    return { x, y: f(x) };
  });
}
