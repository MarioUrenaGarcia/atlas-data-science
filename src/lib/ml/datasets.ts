import type { Random } from '../random/index.ts';

export type TargetFunctionId = 'seno' | 'cuadratica' | 'escalon' | 'lineal';

/** Smooth and rough targets on [0, 1] used to generate regression data. */
export const TARGET_FUNCTIONS: Record<TargetFunctionId, (x: number) => number> = {
  seno: (x) => Math.sin(2 * Math.PI * x),
  cuadratica: (x) => 4 * (x - 0.5) ** 2 - 0.5,
  escalon: (x) => (x < 0.5 ? -0.6 : 0.6),
  lineal: (x) => 1.2 * x - 0.6,
};

export interface RegressionData {
  x: number[];
  y: number[];
}

/** n points with x uniform on [0, 1] and y = f(x) + N(0, sigma^2) noise. */
export function regressionData(
  random: Random,
  f: (x: number) => number,
  n: number,
  sigma: number,
): RegressionData {
  const x = Array.from({ length: n }, () => random.uniform());
  return { x, y: x.map((value) => f(value) + random.normal(0, sigma)) };
}

export interface LabeledPoint {
  x: number;
  y: number;
  label: number;
}

/**
 * Two classes drawn from isotropic normals centered at (-d/2, 0) and
 * (d/2, 0) rotated a little, in equal numbers.
 */
export function twoGaussians(
  random: Random,
  n: number,
  separation: number,
  sd = 1,
): LabeledPoint[] {
  return Array.from({ length: n }, (_, i) => {
    const label = i % 2;
    const cx = (label === 0 ? -1 : 1) * (separation / 2);
    const cy = (label === 0 ? -1 : 1) * (separation / 6);
    return { x: random.normal(cx, sd), y: random.normal(cy, sd), label };
  });
}

/** Two interleaved half circles, a standard non linear two class problem. */
export function twoMoons(random: Random, n: number, noise: number): LabeledPoint[] {
  return Array.from({ length: n }, (_, i) => {
    const label = i % 2;
    const angle = random.uniform(0, Math.PI);
    const x = label === 0 ? Math.cos(angle) : 1 - Math.cos(angle);
    const y = label === 0 ? Math.sin(angle) : 0.5 - Math.sin(angle);
    return { x: x + random.normal(0, noise), y: y + random.normal(0, noise), label };
  });
}

/** Three round groups of equal size, for clustering demonstrations. */
export function threeBlobs(random: Random, n: number, sd: number): LabeledPoint[] {
  const centers: [number, number][] = [
    [-2, -1],
    [2, -1.2],
    [0, 2],
  ];
  return Array.from({ length: n }, (_, i) => {
    const label = i % 3;
    const [cx, cy] = centers[label] ?? [0, 0];
    return { x: random.normal(cx, sd), y: random.normal(cy, sd), label };
  });
}
