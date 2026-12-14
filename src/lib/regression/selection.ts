import { designMatrix, informationCriteria, mallowsCp, ols } from './linear.ts';

export type Criterion = 'rss' | 'aic' | 'bic' | 'cp' | 'r2-ajustada';

/** One candidate model of an all subsets search, identified by the bit mask of its predictors. */
export interface SubsetModel {
  mask: number;
  /** Predictors in the model, the intercept excluded. */
  size: number;
  rss: number;
  aic: number;
  bic: number;
  cp: number;
  adjustedR2: number;
}

/** Indices of the predictors whose bits are set in the mask. */
export function maskMembers(mask: number, p: number): number[] {
  return Array.from({ length: p }, (_, j) => j).filter((j) => (mask >> j) & 1);
}

/**
 * Fits every subset of the p predictor columns with an intercept (2^p
 * models) and scores each one. Mallows' Cp uses the error variance of the
 * full model. Models whose fit fails (collinear columns) are left out.
 */
export function allSubsets(columns: readonly (readonly number[])[], y: readonly number[]): SubsetModel[] {
  const p = columns.length;
  const full = ols(designMatrix(columns), y);
  const sigma2Full = full?.sigma2 ?? NaN;
  const models: SubsetModel[] = [];
  for (let mask = 0; mask < 2 ** p; mask += 1) {
    const members = maskMembers(mask, p);
    // Built row by row so the empty subset still gets its column of ones.
    const fit = ols(y.map((_, i) => [1, ...members.map((j) => columns[j]?.[i] ?? 0)]), y);
    if (!fit) continue;
    const { aic, bic } = informationCriteria(fit);
    models.push({ mask, size: members.length, rss: fit.rss, aic, bic, cp: mallowsCp(fit, sigma2Full), adjustedR2: fit.adjustedR2 });
  }
  return models;
}

/** Score to minimize: every criterion is lower-is-better except adjusted R squared, which is negated. */
export function score(model: SubsetModel, criterion: Criterion): number {
  if (criterion === 'r2-ajustada') return -model.adjustedR2;
  return model[criterion];
}

/** Best model of each size by residual sum of squares, which within one size every criterion agrees with. */
export function bestBySize(models: readonly SubsetModel[]): SubsetModel[] {
  const best: SubsetModel[] = [];
  for (const model of models) {
    const current = best[model.size];
    if (!current || model.rss < current.rss) best[model.size] = model;
  }
  return best.filter(Boolean);
}

/** Model with the lowest score among all. */
export function bestModel(models: readonly SubsetModel[], criterion: Criterion): SubsetModel | undefined {
  return models.reduce<SubsetModel | undefined>((best, m) => (!best || score(m, criterion) < score(best, criterion) ? m : best), undefined);
}

export type Direction = 'adelante' | 'atras' | 'pasos';

export interface StepRecord {
  /** Model after the step. */
  mask: number;
  /** Score of the model reached by adding or removing each predictor, NaN where that move was not available. */
  candidates: number[];
  /** Predictor added (positive move) or removed in the step; -1 in the starting model. */
  changed: number;
  added: boolean;
}

/**
 * Greedy search over the precomputed subsets. Forward selection starts
 * empty and adds the predictor that most lowers the score; backward
 * elimination starts full and removes; the stepwise variant starts empty and
 * at each step takes the best single addition or removal. The search stops
 * when no move lowers the score.
 */
export function stepwisePath(models: readonly SubsetModel[], p: number, direction: Direction, criterion: Criterion): StepRecord[] {
  const byMask = new Map(models.map((m) => [m.mask, m]));
  const value = (mask: number) => {
    const model = byMask.get(mask);
    return model ? score(model, criterion) : Infinity;
  };
  let mask = direction === 'atras' ? 2 ** p - 1 : 0;
  const path: StepRecord[] = [{ mask, candidates: Array.from({ length: p }, () => NaN), changed: -1, added: false }];
  const visited = new Set([mask]);
  for (let guard = 0; guard < 4 * p; guard += 1) {
    const candidates = Array.from({ length: p }, (_, j) => {
      const inModel = (mask >> j) & 1;
      if (inModel && direction === 'adelante') return NaN;
      if (!inModel && direction === 'atras') return NaN;
      return value(mask ^ (1 << j));
    });
    let best = -1;
    candidates.forEach((c, j) => {
      if (Number.isFinite(c) && !visited.has(mask ^ (1 << j)) && (best < 0 || c < (candidates[best] ?? Infinity))) best = j;
    });
    if (best < 0 || (candidates[best] ?? Infinity) >= value(mask)) break;
    const added = !((mask >> best) & 1);
    mask ^= 1 << best;
    visited.add(mask);
    path.push({ mask, candidates, changed: best, added });
  }
  return path;
}
