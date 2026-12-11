import type { LabeledPoint } from './datasets.ts';

export interface Point {
  x: number;
  y: number;
}

/** Majority vote of the k nearest training points (Euclidean), ties broken by the nearest. */
export function knnClassify(train: readonly LabeledPoint[], k: number, query: Point): number {
  const nearest = train
    .map((p, index) => ({ d: (p.x - query.x) ** 2 + (p.y - query.y) ** 2, label: p.label, index }))
    .sort((a, b) => a.d - b.d || a.index - b.index)
    .slice(0, Math.max(1, Math.min(k, train.length)));
  const votes = new Map<number, number>();
  for (const item of nearest) votes.set(item.label, (votes.get(item.label) ?? 0) + 1);
  let best = nearest[0]?.label ?? 0;
  let bestVotes = -1;
  for (const item of nearest) {
    const count = votes.get(item.label) ?? 0;
    if (count > bestVotes) {
      best = item.label;
      bestVotes = count;
    }
  }
  return best;
}

export interface LogisticModel {
  /** Weights for (1, x, y). */
  w: [number, number, number];
}

export function sigmoid(z: number): number {
  return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
}

export function logisticProbability(model: LogisticModel, p: Point): number {
  return sigmoid(model.w[0] + model.w[1] * p.x + model.w[2] * p.y);
}

/** Average cross entropy of the model on labels 0 and 1. */
export function logisticLoss(model: LogisticModel, data: readonly LabeledPoint[]): number {
  if (data.length === 0) return 0;
  let total = 0;
  for (const p of data) {
    const q = Math.min(1 - 1e-12, Math.max(1e-12, logisticProbability(model, p)));
    total -= p.label === 1 ? Math.log(q) : Math.log(1 - q);
  }
  return total / data.length;
}

/** One full batch gradient step on the average cross entropy, with optional L2 penalty. */
export function logisticStep(
  model: LogisticModel,
  data: readonly LabeledPoint[],
  rate: number,
  lambda = 0,
): LogisticModel {
  const grad = [0, 0, 0];
  for (const p of data) {
    const error = logisticProbability(model, p) - (p.label === 1 ? 1 : 0);
    grad[0] = (grad[0] ?? 0) + error;
    grad[1] = (grad[1] ?? 0) + error * p.x;
    grad[2] = (grad[2] ?? 0) + error * p.y;
  }
  const n = Math.max(1, data.length);
  return {
    w: [
      model.w[0] - (rate * (grad[0] ?? 0)) / n,
      model.w[1] - rate * ((grad[1] ?? 0) / n + lambda * model.w[1]),
      model.w[2] - rate * ((grad[2] ?? 0) / n + lambda * model.w[2]),
    ],
  };
}

export function fitLogistic(
  data: readonly LabeledPoint[],
  steps: number,
  rate: number,
  lambda = 0,
): LogisticModel {
  let model: LogisticModel = { w: [0, 0, 0] };
  for (let i = 0; i < steps; i += 1) model = logisticStep(model, data, rate, lambda);
  return model;
}

export interface GaussianClassModel {
  means: [Point, Point];
  /** Shared covariance [[a, b], [b, c]]. */
  covariance: [number, number, number];
  prior1: number;
}

/**
 * Generative two class model: a normal per class with a common covariance
 * and the class frequencies as priors (linear discriminant analysis). The
 * posterior P(y = 1 | x) it implies is logistic in x.
 */
export function fitGaussianClasses(data: readonly LabeledPoint[]): GaussianClassModel {
  const groups = [0, 1].map((label) => data.filter((p) => p.label === label));
  const means = groups.map((g) => ({
    x: g.reduce((s, p) => s + p.x, 0) / Math.max(1, g.length),
    y: g.reduce((s, p) => s + p.y, 0) / Math.max(1, g.length),
  })) as [Point, Point];
  let a = 0;
  let b = 0;
  let c = 0;
  groups.forEach((g, label) => {
    const m = means[label] ?? { x: 0, y: 0 };
    for (const p of g) {
      a += (p.x - m.x) ** 2;
      b += (p.x - m.x) * (p.y - m.y);
      c += (p.y - m.y) ** 2;
    }
  });
  const dof = Math.max(1, data.length - 2);
  return {
    means,
    covariance: [a / dof + 1e-6, b / dof, c / dof + 1e-6],
    prior1: (groups[1]?.length ?? 0) / Math.max(1, data.length),
  };
}

/** Posterior probability of class 1 under the generative model. */
export function gaussianPosterior(model: GaussianClassModel, p: Point): number {
  const [a, b, c] = model.covariance;
  const det = a * c - b * b;
  const inv = [c / det, -b / det, a / det];
  const quad = (m: Point) => {
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    return (inv[0] ?? 0) * dx * dx + 2 * (inv[1] ?? 0) * dx * dy + (inv[2] ?? 0) * dy * dy;
  };
  const prior1 = Math.min(1 - 1e-9, Math.max(1e-9, model.prior1));
  const logit = -0.5 * quad(model.means[1]) + 0.5 * quad(model.means[0]) + Math.log(prior1 / (1 - prior1));
  return sigmoid(logit);
}

/** One Lloyd iteration: assign each point to the nearest center, then move centers to the means. */
export function kmeansStep(
  points: readonly Point[],
  centers: readonly Point[],
): { assignment: number[]; centers: Point[]; inertia: number } {
  const assignment = points.map((p) => {
    let best = 0;
    let bestD = Infinity;
    centers.forEach((c, j) => {
      const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    });
    return best;
  });
  const next = centers.map((c, j) => {
    const members = points.filter((_, i) => assignment[i] === j);
    if (members.length === 0) return c;
    return {
      x: members.reduce((s, p) => s + p.x, 0) / members.length,
      y: members.reduce((s, p) => s + p.y, 0) / members.length,
    };
  });
  const inertia = points.reduce((s, p, i) => {
    const c = next[assignment[i] ?? 0] ?? { x: 0, y: 0 };
    return s + (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
  }, 0);
  return { assignment, centers: next, inertia };
}

/**
 * One sweep of label propagation on a Gaussian similarity graph: every
 * unlabeled point takes the weighted average of its neighbors' class
 * scores, and labeled points keep their labels.
 */
export function propagateLabels(
  points: readonly Point[],
  scores: readonly number[],
  fixed: readonly boolean[],
  bandwidth: number,
): number[] {
  return points.map((p, i) => {
    if (fixed[i]) return scores[i] ?? 0.5;
    let weight = 0;
    let total = 0;
    points.forEach((q, j) => {
      if (i === j) return;
      const w = Math.exp(-((p.x - q.x) ** 2 + (p.y - q.y) ** 2) / (2 * bandwidth * bandwidth));
      weight += w;
      total += w * (scores[j] ?? 0.5);
    });
    return weight > 0 ? total / weight : (scores[i] ?? 0.5);
  });
}
