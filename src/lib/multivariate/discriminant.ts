import { determinant, inverse, multiplyVector, type Matrix, type Vector } from '../linalg/index.ts';
import { covarianceMatrix, meanVector, type DataMatrix } from './descriptive.ts';

export interface DiscriminantModel {
  kind: 'lineal' | 'cuadratico';
  priors: number[];
  means: Vector[];
  /** One covariance per class (QDA) or the pooled covariance repeated (LDA). */
  covariances: Matrix[];
  inverses: Matrix[];
  logDeterminants: number[];
}

/**
 * Fits linear or quadratic discriminant analysis to labeled groups. Both
 * assume a normal distribution in each class; LDA uses one pooled
 * covariance, so the boundaries are linear, while QDA estimates one
 * covariance per class and gets quadratic boundaries. Priors are the class
 * proportions.
 */
export function fitDiscriminant(
  groups: readonly DataMatrix[],
  kind: 'lineal' | 'cuadratico',
): DiscriminantModel {
  const total = groups.reduce((sum, g) => sum + g.length, 0);
  const means = groups.map((g) => meanVector(g));
  const own = groups.map((g) => covarianceMatrix(g));
  const p = means[0]?.length ?? 0;
  const pooled: Matrix = Array.from({ length: p }, (_, j) =>
    Array.from(
      { length: p },
      (_, l) =>
        groups.reduce((sum, g, c) => sum + (g.length - 1) * (own[c]?.[j]?.[l] ?? 0), 0) /
        (total - groups.length),
    ),
  );
  const covariances = kind === 'lineal' ? groups.map(() => pooled) : own;
  const inverses = covariances.map((s) => inverse(s) ?? s.map((row) => row.map(() => 0)));
  return {
    kind,
    priors: groups.map((g) => g.length / total),
    means,
    covariances,
    inverses,
    logDeterminants: covariances.map((s) => Math.log(Math.max(1e-300, determinant(s)))),
  };
}

/**
 * Discriminant score of class k at x: log π_k - 1/2 log|Σ_k| - 1/2 (x - μ_k)ᵀ Σ_k^{-1} (x - μ_k),
 * the log of the class posterior up to a common constant.
 */
export function discriminantScores(model: DiscriminantModel, x: Vector): number[] {
  return model.means.map((mu, k) => {
    const d = x.map((value, j) => value - (mu[j] ?? 0));
    const sd = multiplyVector(model.inverses[k] ?? [], d);
    const quadratic = d.reduce((sum, value, j) => sum + value * (sd[j] ?? 0), 0);
    return Math.log(model.priors[k] ?? 0) - 0.5 * (model.logDeterminants[k] ?? 0) - 0.5 * quadratic;
  });
}

/** Posterior class probabilities from the discriminant scores. */
export function discriminantPosterior(model: DiscriminantModel, x: Vector): number[] {
  const scores = discriminantScores(model, x);
  const top = Math.max(...scores);
  const exp = scores.map((s) => Math.exp(s - top));
  const sum = exp.reduce((a, b) => a + b, 0);
  return exp.map((e) => e / sum);
}

export function classify(model: DiscriminantModel, x: Vector): number {
  const scores = discriminantScores(model, x);
  return scores.indexOf(Math.max(...scores));
}

/**
 * Fisher's linear discriminant direction for two groups:
 * w = S_p^{-1} (x̄_1 - x̄_0), the projection that maximizes the ratio of the
 * between-group separation to the within-group variance.
 */
export function fisherDirection(a: DataMatrix, b: DataMatrix): Vector {
  const model = fitDiscriminant([a, b], 'lineal');
  const diff = (model.means[1] ?? []).map((value, j) => value - (model.means[0]?.[j] ?? 0));
  return multiplyVector(model.inverses[0] ?? [], diff);
}
