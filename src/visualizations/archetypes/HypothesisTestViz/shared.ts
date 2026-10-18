import { normal } from '../../../lib/distributions/index.ts';
import type { Alternative } from '../../../lib/inference/tests.ts';

const standard = normal(0, 1);

export const ALTERNATIVE_OPTIONS = [
  { value: 'dos-colas', label: 'Dos colas (≠)' },
  { value: 'mayor', label: 'Cola derecha (>)' },
  { value: 'menor', label: 'Cola izquierda (<)' },
];

export interface Critical {
  lower: number;
  upper: number;
}

/** Critical values of a z test; the side that is not used is infinite. */
export function criticalValues(alpha: number, alternative: Alternative): Critical {
  switch (alternative) {
    case 'dos-colas': {
      const z = standard.quantile(1 - alpha / 2);
      return { lower: -z, upper: z };
    }
    case 'mayor':
      return { lower: Number.NEGATIVE_INFINITY, upper: standard.quantile(1 - alpha) };
    case 'menor':
      return { lower: standard.quantile(alpha), upper: Number.POSITIVE_INFINITY };
  }
}

export function isRejected(z: number, crit: Critical, alternative: Alternative): boolean {
  if (alternative === 'mayor') return z >= crit.upper;
  if (alternative === 'menor') return z <= crit.lower;
  return z <= crit.lower || z >= crit.upper;
}
