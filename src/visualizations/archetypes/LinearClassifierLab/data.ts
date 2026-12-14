import { twoGaussians, threeBlobs, type LabeledPoint } from '../../../lib/ml/datasets.ts';
import type { Random } from '../../../lib/random/index.ts';
import type { PlaneDomain } from './ClassifierPlane.tsx';

/** Padded bounding box of the points, so every point and the boundary stay visible. */
export function planeDomain(points: readonly { x: number; y: number }[], pad = 0.6): PlaneDomain {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    x: [Math.min(...xs) - pad, Math.max(...xs) + pad],
    y: [Math.min(...ys) - pad, Math.max(...ys) + pad],
  };
}

/** Two classes, labels 0 and 1, whose centers are `separation` apart. */
export function twoClassData(random: Random, n: number, separation: number): LabeledPoint[] {
  return twoGaussians(random, n, separation, 1);
}

/** Centers of the four-class scenario, a square of groups. */
const FOUR_CENTERS: [number, number][] = [
  [-2, -2],
  [2, -2],
  [2, 2],
  [-2, 2],
];

/** Three or four round groups of equal size, labels 0 to classes - 1. */
export function multiClassData(
  random: Random,
  n: number,
  classes: 3 | 4,
  sd: number,
): LabeledPoint[] {
  if (classes === 3) return threeBlobs(random, n, sd);
  return Array.from({ length: n }, (_, i) => {
    const label = i % 4;
    const [cx, cy] = FOUR_CENTERS[label] ?? [0, 0];
    return { x: random.normal(cx, sd), y: random.normal(cy, sd), label };
  });
}

/** Share of points whose predicted class equals the label. */
export function accuracy(
  data: readonly LabeledPoint[],
  predict: (p: LabeledPoint) => number,
): number {
  if (data.length === 0) return 0;
  return data.filter((p) => predict(p) === p.label).length / data.length;
}

/** Logit of a probability, the score level of the contour where the probability equals q. */
export function logit(q: number): number {
  return Math.log(q / (1 - q));
}
