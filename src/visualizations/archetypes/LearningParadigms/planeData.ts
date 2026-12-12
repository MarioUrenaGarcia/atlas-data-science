import { threeBlobs, twoGaussians, twoMoons, type LabeledPoint } from '../../../lib/ml/datasets.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';

export type PlaneDataId = 'gaussianas' | 'lunas' | 'grupos';

export function classColor(label: number): string {
  if (label === 0) return DATA_COLORS.primary;
  if (label === 1) return DATA_COLORS.secondary;
  return seriesColor(label + 1);
}

/** Region of the plane that frames each data set with some margin. */
export const PLANE_DOMAINS: Record<PlaneDataId, { x: [number, number]; y: [number, number] }> = {
  gaussianas: { x: [-4.5, 4.5], y: [-3.5, 3.5] },
  lunas: { x: [-1.6, 2.6], y: [-1.2, 1.7] },
  grupos: { x: [-5, 5], y: [-4, 4.5] },
};

export function planeData(kind: PlaneDataId, random: Random, n: number, spread = 1): LabeledPoint[] {
  switch (kind) {
    case 'gaussianas':
      return twoGaussians(random, n, 2.5, spread);
    case 'lunas':
      return twoMoons(random, n, 0.15 * spread);
    case 'grupos':
      return threeBlobs(random, n, 0.8 * spread);
  }
}
