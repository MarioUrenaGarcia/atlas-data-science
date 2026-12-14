import type { Random } from '../../../lib/random/index.ts';
import { mean, median, quantile, standardDeviation, variance } from '../../../lib/stats/index.ts';
import {
  bcaInterval,
  jackknife,
  normalBootstrapInterval,
  percentileInterval,
  resample,
  type Interval,
  type Statistic,
} from '../../../lib/inference/resampling.ts';
import type { INTERVAL_METHODS, STATISTICS } from './schema.ts';

export type StatisticId = (typeof STATISTICS)[number];
export type IntervalMethod = (typeof INTERVAL_METHODS)[number];

export const STATISTIC_FUNCTIONS: Record<StatisticId, Statistic> = {
  media: mean,
  mediana: median,
  desviacion: standardDeviation,
  // The plug-in variance (divides by n) is biased, which makes it a useful case for bias estimates.
  varianza: (x) => variance(x, true),
};

export const STATISTIC_OPTIONS: { value: StatisticId; label: string }[] = [
  { value: 'media', label: 'Media' },
  { value: 'mediana', label: 'Mediana' },
  { value: 'desviacion', label: 'Desviación estándar' },
  { value: 'varianza', label: 'Varianza que divide entre n' },
];

export const STATISTIC_NAMES: Record<StatisticId, string> = {
  media: 'media',
  mediana: 'mediana',
  desviacion: 'desviación estándar',
  varianza: 'varianza que divide entre n',
};

export const STATISTIC_TEX: Record<StatisticId, string> = {
  media: '\\bar{x}',
  mediana: '\\tilde{x}',
  desviacion: 's',
  varianza: 's_n^2',
};

export const METHOD_OPTIONS: { value: IntervalMethod; label: string }[] = [
  { value: 'percentil', label: 'Percentil' },
  { value: 'bca', label: 'BCa' },
  { value: 'bootstrap-t', label: 'Bootstrap-t' },
  { value: 'normal', label: 'Normal con error estándar bootstrap' },
];

export const METHOD_NAMES: Record<IntervalMethod, string> = {
  percentil: 'percentil',
  bca: 'BCa',
  'bootstrap-t': 'bootstrap-t',
  normal: 'normal',
};

/** Shape of the water-consumption population: Gamma(2) with mean 15 m3 per month. */
export const POPULATION_SHAPE = 2;
export const POPULATION_MEAN = 15;

export function drawConsumption(g: Random): number {
  return Math.round(g.gamma(POPULATION_SHAPE, POPULATION_SHAPE / POPULATION_MEAN) * 10) / 10;
}

export function drawConsumptionSample(g: Random, n: number): number[] {
  return Array.from({ length: n }, () => drawConsumption(g));
}

/**
 * Population value of each statistic for Gamma(2, rate 2/15): mean 15,
 * variance 112.5; the median is the root of the CDF found by bisection.
 */
export function populationValue(id: StatisticId): number {
  const variancePop = (POPULATION_SHAPE * POPULATION_MEAN ** 2) / POPULATION_SHAPE ** 2;
  switch (id) {
    case 'media':
      return POPULATION_MEAN;
    case 'desviacion':
      return Math.sqrt(variancePop);
    case 'varianza':
      return variancePop;
    case 'mediana': {
      // Gamma(2, r): F(x) = 1 - e^{-rx}(1 + rx).
      const r = POPULATION_SHAPE / POPULATION_MEAN;
      let lo = 0;
      let hi = 100;
      for (let k = 0; k < 80; k += 1) {
        const mid = (lo + hi) / 2;
        if (1 - Math.exp(-r * mid) * (1 + r * mid) < 0.5) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
  }
}

export interface BootstrapRun {
  /** Statistic of each resample. */
  values: number[];
  /** Studentized value of each resample (NaN when its jackknife spread is 0). */
  tStar: number[];
}

/** B resamples with their statistic and studentized value, for all interval methods at once. */
export function bootstrapRun(
  g: Random,
  sample: readonly number[],
  statistic: Statistic,
  B: number,
): BootstrapRun {
  const estimate = statistic(sample);
  const values: number[] = [];
  const tStar: number[] = [];
  for (let b = 0; b < B; b += 1) {
    const r = resample(g, sample);
    const v = statistic(r);
    const se = jackknife(r, statistic).se;
    values.push(v);
    tStar.push(se > 0 ? (v - estimate) / se : NaN);
  }
  return { values, tStar };
}

export type IntervalSet = Record<IntervalMethod, Interval> & { z0: number; acceleration: number };

/** The four bootstrap intervals computed from the first resamples of a run. */
export function intervalsFrom(
  sample: readonly number[],
  statistic: Statistic,
  values: readonly number[],
  tStar: readonly number[],
  alpha: number,
): IntervalSet {
  const estimate = statistic(sample);
  const seHat = jackknife(sample, statistic).se;
  const bca = bcaInterval(sample, statistic, values, alpha);
  const t = tStar.filter(Number.isFinite);
  return {
    percentil: percentileInterval(values, alpha),
    bca: { lower: bca.lower, upper: bca.upper },
    'bootstrap-t': t.length
      ? {
          lower: estimate - quantile(t, 1 - alpha / 2) * seHat,
          upper: estimate - quantile(t, alpha / 2) * seHat,
        }
      : { lower: estimate, upper: estimate },
    normal: normalBootstrapInterval(estimate, values, alpha),
    z0: bca.z0,
    acceleration: bca.acceleration,
  };
}
