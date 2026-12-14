import type { Point } from './classifiers.ts';
import type { LabeledPoint } from './datasets.ts';

/** Bivariate normal of one class: mean, covariance [[a, b], [b, c]] and prior. */
export interface GaussianClass {
  mean: Point;
  covariance: [number, number, number];
  prior: number;
}

/** Log density of a bivariate normal with covariance [[a, b], [b, c]]. */
export function gaussianLogDensity2(
  p: Point,
  mean: Point,
  [a, b, c]: [number, number, number],
): number {
  const det = a * c - b * b;
  const dx = p.x - mean.x;
  const dy = p.y - mean.y;
  const quad = (c * dx * dx - 2 * b * dx * dy + a * dy * dy) / det;
  return -0.5 * quad - 0.5 * Math.log(det) - Math.log(2 * Math.PI);
}

/** Posterior probabilities of each class from per-class log likelihoods and priors. */
export function posteriorFromLogs(
  logLikelihoods: readonly number[],
  priors: readonly number[],
): number[] {
  const logs = logLikelihoods.map((l, k) => l + Math.log(Math.max(1e-300, priors[k] ?? 0)));
  const top = Math.max(...logs);
  const exps = logs.map((l) => Math.exp(l - top));
  const total = exps.reduce((s, e) => s + e, 0);
  return exps.map((e) => e / total);
}

/** Posterior of each class under known class densities (the Bayes optimal classifier). */
export function gaussianPosteriors(classes: readonly GaussianClass[], p: Point): number[] {
  return posteriorFromLogs(
    classes.map((g) => gaussianLogDensity2(p, g.mean, g.covariance)),
    classes.map((g) => g.prior),
  );
}

export type CovarianceKind = 'compartida' | 'separada' | 'diagonal';

/**
 * Fitted Gaussian class models: QDA uses a separate covariance per class, LDA
 * the pooled covariance, and Gaussian naive Bayes a diagonal covariance per
 * class (independent features within each class).
 */
export function fitGaussianClassifier(
  data: readonly LabeledPoint[],
  classes: number,
  kind: CovarianceKind,
): GaussianClass[] {
  const groups = Array.from({ length: classes }, (_, k) => data.filter((p) => p.label === k));
  const means = groups.map((g) => ({
    x: g.reduce((s, p) => s + p.x, 0) / Math.max(1, g.length),
    y: g.reduce((s, p) => s + p.y, 0) / Math.max(1, g.length),
  }));
  const scatter = groups.map((g, k) => {
    const m = means[k] ?? { x: 0, y: 0 };
    let a = 0;
    let b = 0;
    let c = 0;
    for (const p of g) {
      a += (p.x - m.x) ** 2;
      b += (p.x - m.x) * (p.y - m.y);
      c += (p.y - m.y) ** 2;
    }
    return [a, b, c] as [number, number, number];
  });
  const ridge = 1e-6;
  let pooled: [number, number, number] = [0, 0, 0];
  if (kind === 'compartida') {
    const total = scatter.reduce<[number, number, number]>(
      (s, m) => [s[0] + m[0], s[1] + m[1], s[2] + m[2]],
      [0, 0, 0],
    );
    const dof = Math.max(1, data.length - classes);
    pooled = [total[0] / dof + ridge, total[1] / dof, total[2] / dof + ridge];
  }
  return groups.map((g, k) => {
    const n = Math.max(1, g.length - 1);
    const s = scatter[k] ?? [0, 0, 0];
    const covariance: [number, number, number] =
      kind === 'compartida'
        ? pooled
        : kind === 'separada'
          ? [s[0] / n + ridge, s[1] / n, s[2] / n + ridge]
          : [s[0] / n + ridge, 0, s[2] / n + ridge];
    return {
      mean: means[k] ?? { x: 0, y: 0 },
      covariance,
      prior: g.length / Math.max(1, data.length),
    };
  });
}

/** Most probable class under a set of Gaussian class models. */
export function gaussianPredict(classes: readonly GaussianClass[], p: Point): number {
  const post = gaussianPosteriors(classes, p);
  return post.indexOf(Math.max(...post));
}

/**
 * Multinomial naive Bayes on word counts: per class, the probability of each
 * word is (count + alpha) / (total + alpha V), with Laplace smoothing alpha.
 */
export function multinomialWordProbabilities(counts: readonly number[], alpha: number): number[] {
  const total = counts.reduce((s, c) => s + c, 0);
  const v = counts.length;
  return counts.map((c) => (c + alpha) / (total + alpha * v));
}

/** Log posterior (up to a constant) of a document given its word counts, for each class. */
export function multinomialLogScores(
  document: readonly number[],
  classWordProbabilities: readonly (readonly number[])[],
  priors: readonly number[],
): number[] {
  return classWordProbabilities.map((probs, k) => {
    let score = Math.log(Math.max(1e-300, priors[k] ?? 0));
    document.forEach((count, j) => {
      if (count > 0) score += count * Math.log(Math.max(1e-300, probs[j] ?? 0));
    });
    return score;
  });
}

/**
 * Bernoulli naive Bayes: per class, the probability that each feature is
 * present is (documents with it + alpha) / (documents + 2 alpha). Absent
 * features count through 1 - p, unlike the multinomial model.
 */
export function bernoulliFeatureProbabilities(
  presentCounts: readonly number[],
  documents: number,
  alpha: number,
): number[] {
  return presentCounts.map((c) => (c + alpha) / (documents + 2 * alpha));
}

export function bernoulliLogScores(
  present: readonly boolean[],
  classFeatureProbabilities: readonly (readonly number[])[],
  priors: readonly number[],
): number[] {
  return classFeatureProbabilities.map((probs, k) => {
    let score = Math.log(Math.max(1e-300, priors[k] ?? 0));
    present.forEach((on, j) => {
      const q = Math.min(1 - 1e-12, Math.max(1e-12, probs[j] ?? 0));
      score += on ? Math.log(q) : Math.log(1 - q);
    });
    return score;
  });
}

/** Softmax of log scores into probabilities. */
export function normalizeLogScores(scores: readonly number[]): number[] {
  return posteriorFromLogs(
    scores,
    scores.map(() => 1),
  );
}

/** Probability that two Gaussian classes are misclassified by the optimal rule, by grid integration. */
export function bayesErrorOnGrid(
  classes: readonly GaussianClass[],
  bounds: [number, number, number, number],
  cells: number,
): number {
  const [x0, x1, y0, y1] = bounds;
  const dx = (x1 - x0) / cells;
  const dy = (y1 - y0) / cells;
  let error = 0;
  for (let i = 0; i < cells; i += 1) {
    for (let j = 0; j < cells; j += 1) {
      const p = { x: x0 + (i + 0.5) * dx, y: y0 + (j + 0.5) * dy };
      const weighted = classes.map(
        (g) => g.prior * Math.exp(gaussianLogDensity2(p, g.mean, g.covariance)),
      );
      const total = weighted.reduce((s, w) => s + w, 0);
      error += (total - Math.max(...weighted)) * dx * dy;
    }
  }
  return error;
}
