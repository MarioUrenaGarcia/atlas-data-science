import { Random } from '../../../lib/random/index.ts';
import {
  fitArma,
  informationCriteria,
  isInvertible,
  simulateArma,
  type ArmaFit,
} from '../../../lib/timeseries/index.ts';

export interface HiddenModel {
  name: string;
  ar: number[];
  ma: number[];
}

/** Models whose ACF and PACF patterns are worth recognizing. */
export const HIDDEN_MODELS: readonly HiddenModel[] = [
  { name: 'AR(1) con φ = 0.7', ar: [0.7], ma: [] },
  { name: 'AR(2) con φ = (0.5, 0.3)', ar: [0.5, 0.3], ma: [] },
  { name: 'MA(1) con θ = 0.7', ar: [], ma: [0.7] },
  { name: 'MA(2) con θ = (0.6, 0.4)', ar: [], ma: [0.6, 0.4] },
  { name: 'ARMA(1,1) con φ = 0.6 y θ = 0.4', ar: [0.6], ma: [0.4] },
];

export function simulateModel(model: HiddenModel, n: number, seed: number): number[] {
  return simulateArma({ ar: model.ar, ma: model.ma, sigma: 1 }, n, new Random(seed));
}

export type Criterion = 'aic' | 'aicc' | 'bic';

export interface GridCell {
  p: number;
  q: number;
  fit: ArmaFit | null;
  aic: number;
  aicc: number;
  bic: number;
}

/**
 * ARMA(p, q) fits by Hannan-Rissanen for every p, q up to the limits. The
 * criteria use the conditional likelihood on a common sample (the residuals
 * from time maxP on), because a model that conditions on fewer initial values
 * would otherwise gain about log(2 pi sigma^2) + 1 per dropped observation.
 * Fits whose MA part is not invertible are left out: their conditional
 * residuals grow without bound.
 */
export function criteriaGrid(series: readonly number[], maxP: number, maxQ: number): GridCell[][] {
  return Array.from({ length: maxP + 1 }, (_, p) =>
    Array.from({ length: maxQ + 1 }, (_, q) => {
      const fit = fitArma(series, p, q);
      if (!fit || !isInvertible(fit.ma))
        return { p, q, fit: null, aic: Number.NaN, aicc: Number.NaN, bic: Number.NaN };
      const residuals = fit.residuals.slice(maxP - p);
      const n = residuals.length;
      const sigma2 = residuals.reduce((a, e) => a + e * e, 0) / n;
      const logLikelihood = -0.5 * n * (Math.log(2 * Math.PI * sigma2) + 1);
      const ic = informationCriteria(logLikelihood, fit.parameters, n);
      return { p, q, fit: { ...fit, logLikelihood, observations: n }, ...ic };
    }),
  );
}

export function bestCell(
  grid: readonly (readonly GridCell[])[],
  criterion: Criterion,
): GridCell | null {
  let best: GridCell | null = null;
  for (const row of grid)
    for (const cell of row)
      if (Number.isFinite(cell[criterion]) && (!best || cell[criterion] < best[criterion]))
        best = cell;
  return best;
}
