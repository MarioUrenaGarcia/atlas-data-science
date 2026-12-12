import type { DistributionId } from '../../shared/distributionIds.ts';

/** Parameter that shapes each discrete family, swept front to back in the 3D view. */
export const SWEEP_PARAMETER: Partial<Record<DistributionId, string>> = {
  bernoulli: 'p',
  binomial: 'p',
  geometrica: 'p',
  'binomial-negativa': 'p',
  logaritmica: 'p',
  'poisson-inflada': 'pi',
  poisson: 'lambda',
  skellam: 'mu1',
  'beta-binomial': 'alpha',
  zipf: 's',
  hipergeometrica: 'K',
  'uniforme-discreta': 'b',
};

/**
 * Five rows plus the current value: more rows crowd their labels together
 * on a phone. Probability-like parameters span the useful part of (0, 1).
 */
const PROBABILITY_ROWS = [0.1, 0.3, 0.5, 0.7, 0.9];
/** Rates and counts are swept as multiples of the current value. */
const MULTIPLES = [0.25, 0.5, 1, 2, 3];
const ZIPF_ROWS = [0, 0.75, 1.5, 2.25, 3];

interface Bounds {
  min: number;
  max: number;
  /** Values are snapped to this grid, so a clicked row is a value the control can take. */
  snap: (value: number) => number;
}

/**
 * Values of the swept parameter, in increasing order, always containing the
 * current one: it replaces the nearest candidate, so the highlighted row is
 * exactly the distribution drawn in the flat view.
 */
export function sweepValues(key: string, current: number, bounds: Bounds): number[] {
  const candidates =
    key === 'p' || key === 'pi'
      ? PROBABILITY_ROWS
      : key === 's'
        ? ZIPF_ROWS
        : MULTIPLES.map((factor) => factor * current);
  const inside = candidates
    .map((value) => bounds.snap(Math.min(bounds.max, Math.max(bounds.min, value))))
    .filter((value) => Number.isFinite(value));
  let nearest = 0;
  inside.forEach((value, index) => {
    if (Math.abs(value - current) < Math.abs((inside[nearest] ?? Infinity) - current))
      nearest = index;
  });
  inside[nearest] = current;
  return [...new Set(inside)].sort((a, b) => a - b);
}
