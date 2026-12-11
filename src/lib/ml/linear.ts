import type { LabeledPoint } from './datasets.ts';
import { logisticProbability, logisticStep, type LogisticModel, type Point } from './classifiers.ts';

/** Weights (w0, w1, w2) of the score w0 + w1 x + w2 y; the sign of the score is the class. */
export type LinearWeights = [number, number, number];

export function linearScore(w: LinearWeights, p: Point): number {
  return w[0] + w[1] * p.x + w[2] * p.y;
}

/** Label 1 maps to +1 and every other label to -1, the convention of the perceptron. */
export function signedLabel(label: number): 1 | -1 {
  return label === 1 ? 1 : -1;
}

export interface PerceptronUpdate {
  /** Index of the misclassified point that caused the update. */
  index: number;
  before: LinearWeights;
  after: LinearWeights;
}

/**
 * One perceptron update on point i: if y (w . x) <= 0 the weights move by
 * rate * y * x, which rotates the boundary toward classifying that point
 * correctly. Points on the boundary count as mistakes so that the zero
 * vector, where every score is 0, always gets updated.
 */
export function perceptronUpdate(
  w: LinearWeights,
  p: LabeledPoint,
  rate = 1,
): { w: LinearWeights; mistake: boolean } {
  const y = signedLabel(p.label);
  if (y * linearScore(w, p) > 0) return { w, mistake: false };
  return { w: [w[0] + rate * y, w[1] + rate * y * p.x, w[2] + rate * y * p.y], mistake: true };
}

/** A full pass over the data in the given order, keeping every update for animation. */
export function perceptronEpoch(
  w: LinearWeights,
  data: readonly LabeledPoint[],
  order: readonly number[] = data.map((_, i) => i),
  rate = 1,
): { w: LinearWeights; updates: PerceptronUpdate[] } {
  let current = w;
  const updates: PerceptronUpdate[] = [];
  for (const index of order) {
    const point = data[index];
    if (!point) continue;
    const result = perceptronUpdate(current, point, rate);
    if (result.mistake) updates.push({ index, before: current, after: result.w });
    current = result.w;
  }
  return { w: current, updates };
}

/** Runs epochs until one has no mistakes or the epoch limit is reached. */
export function trainPerceptron(
  data: readonly LabeledPoint[],
  maxEpochs: number,
  rate = 1,
): { w: LinearWeights; epochs: number; updates: number; converged: boolean } {
  let w: LinearWeights = [0, 0, 0];
  let updates = 0;
  for (let epoch = 1; epoch <= maxEpochs; epoch += 1) {
    const result = perceptronEpoch(w, data, undefined, rate);
    w = result.w;
    updates += result.updates.length;
    if (result.updates.length === 0) return { w, epochs: epoch, updates, converged: true };
  }
  return { w, epochs: maxEpochs, updates, converged: false };
}

export function misclassified(w: LinearWeights, data: readonly LabeledPoint[]): number[] {
  return data.flatMap((p, i) => (signedLabel(p.label) * linearScore(w, p) > 0 ? [] : [i]));
}

/**
 * Geometric margin of a separating boundary: the smallest signed distance
 * from a point to the line, negative if some point is on the wrong side.
 */
export function geometricMargin(w: LinearWeights, data: readonly LabeledPoint[]): number {
  const norm = Math.hypot(w[1], w[2]);
  if (norm === 0 || data.length === 0) return 0;
  return Math.min(...data.map((p) => (signedLabel(p.label) * linearScore(w, p)) / norm));
}

/**
 * Novikoff's bound (R / gamma)^2 on the number of perceptron mistakes,
 * with R the largest norm of the augmented inputs (1, x, y) and gamma the
 * margin of a unit separator in that augmented space.
 */
export function perceptronMistakeBound(w: LinearWeights, data: readonly LabeledPoint[]): number {
  const norm = Math.hypot(w[0], w[1], w[2]);
  if (norm === 0 || data.length === 0) return Infinity;
  const gamma = Math.min(...data.map((p) => (signedLabel(p.label) * linearScore(w, p)) / norm));
  if (gamma <= 0) return Infinity;
  const radius = Math.max(...data.map((p) => Math.hypot(1, p.x, p.y)));
  return (radius / gamma) ** 2;
}

/** Softmax with the maximum subtracted first, so large scores do not overflow. */
export function softmax(scores: readonly number[]): number[] {
  if (scores.length === 0) return [];
  const top = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - top));
  const total = exps.reduce((s, e) => s + e, 0);
  return exps.map((e) => e / total);
}

/** One weight vector per class for multinomial logistic regression. */
export type SoftmaxModel = LinearWeights[];

export function softmaxProbabilities(model: SoftmaxModel, p: Point): number[] {
  return softmax(model.map((w) => linearScore(w, p)));
}

export function softmaxPredict(model: SoftmaxModel, p: Point): number {
  const probs = softmaxProbabilities(model, p);
  return probs.indexOf(Math.max(...probs));
}

/** Average cross entropy of the softmax model, labels 0 to K - 1. */
export function softmaxLoss(model: SoftmaxModel, data: readonly LabeledPoint[]): number {
  if (data.length === 0) return 0;
  let total = 0;
  for (const p of data) total -= Math.log(Math.max(1e-12, softmaxProbabilities(model, p)[p.label] ?? 0));
  return total / data.length;
}

/**
 * One batch gradient step on the softmax cross entropy. The gradient for
 * class k is the average of (p_k - 1{y = k}) times the augmented input,
 * the multiclass version of the logistic gradient.
 */
export function softmaxStep(
  model: SoftmaxModel,
  data: readonly LabeledPoint[],
  rate: number,
  lambda = 0,
): SoftmaxModel {
  const grads = model.map(() => [0, 0, 0]);
  for (const p of data) {
    const probs = softmaxProbabilities(model, p);
    probs.forEach((q, k) => {
      const error = q - (p.label === k ? 1 : 0);
      const g = grads[k];
      if (!g) return;
      g[0] = (g[0] ?? 0) + error;
      g[1] = (g[1] ?? 0) + error * p.x;
      g[2] = (g[2] ?? 0) + error * p.y;
    });
  }
  const n = Math.max(1, data.length);
  return model.map((w, k) => {
    const g = grads[k] ?? [0, 0, 0];
    return [
      w[0] - (rate * (g[0] ?? 0)) / n,
      w[1] - rate * ((g[1] ?? 0) / n + lambda * w[1]),
      w[2] - rate * ((g[2] ?? 0) / n + lambda * w[2]),
    ];
  });
}

export function fitSoftmax(
  data: readonly LabeledPoint[],
  classes: number,
  steps: number,
  rate: number,
  lambda = 0,
): SoftmaxModel {
  let model: SoftmaxModel = Array.from({ length: classes }, (): LinearWeights => [0, 0, 0]);
  for (let i = 0; i < steps; i += 1) model = softmaxStep(model, data, rate, lambda);
  return model;
}

/** Gradient of the average logistic cross entropy, with its Euclidean norm. */
export function logisticGradient(model: LogisticModel, data: readonly LabeledPoint[]): { grad: LinearWeights; norm: number } {
  const grad: LinearWeights = [0, 0, 0];
  for (const p of data) {
    const error = logisticProbability(model, p) - (p.label === 1 ? 1 : 0);
    grad[0] += error;
    grad[1] += error * p.x;
    grad[2] += error * p.y;
  }
  const n = Math.max(1, data.length);
  const scaled: LinearWeights = [grad[0] / n, grad[1] / n, grad[2] / n];
  return { grad: scaled, norm: Math.hypot(...scaled) };
}

/** A stochastic gradient step that uses only the points in `batch`. */
export function logisticMinibatchStep(
  model: LogisticModel,
  data: readonly LabeledPoint[],
  batch: readonly number[],
  rate: number,
  lambda = 0,
): LogisticModel {
  const points = batch.flatMap((i) => (data[i] ? [data[i]] : []));
  return logisticStep(model, points, rate, lambda);
}

/** Binary models trained one per class, each separating that class from the rest. */
export function oneVsRest(
  data: readonly LabeledPoint[],
  classes: number,
  fit: (binary: LabeledPoint[]) => LogisticModel,
): LogisticModel[] {
  return Array.from({ length: classes }, (_, k) => fit(data.map((p) => ({ ...p, label: p.label === k ? 1 : 0 }))));
}

/** The class whose one against the rest model gives the highest probability. */
export function oneVsRestPredict(models: readonly LogisticModel[], p: Point): number {
  const probs = models.map((m) => logisticProbability(m, p));
  return probs.indexOf(Math.max(...probs));
}

export interface PairModel {
  a: number;
  b: number;
  /** Probability of class a against class b. */
  model: LogisticModel;
}

/** One binary model per pair of classes, trained only on the points of those two classes. */
export function oneVsOne(
  data: readonly LabeledPoint[],
  classes: number,
  fit: (binary: LabeledPoint[]) => LogisticModel,
): PairModel[] {
  const pairs: PairModel[] = [];
  for (let a = 0; a < classes; a += 1) {
    for (let b = a + 1; b < classes; b += 1) {
      const subset = data.filter((p) => p.label === a || p.label === b).map((p) => ({ ...p, label: p.label === a ? 1 : 0 }));
      pairs.push({ a, b, model: fit(subset) });
    }
  }
  return pairs;
}

/** Votes of every pairwise model; ties go to the class with the larger summed probability. */
export function oneVsOneVotes(pairs: readonly PairModel[], classes: number, p: Point): { votes: number[]; winner: number } {
  const votes = Array.from({ length: classes }, () => 0);
  const support = Array.from({ length: classes }, () => 0);
  for (const pair of pairs) {
    const q = logisticProbability(pair.model, p);
    votes[q >= 0.5 ? pair.a : pair.b] = (votes[q >= 0.5 ? pair.a : pair.b] ?? 0) + 1;
    support[pair.a] = (support[pair.a] ?? 0) + q;
    support[pair.b] = (support[pair.b] ?? 0) + 1 - q;
  }
  let winner = 0;
  for (let k = 1; k < classes; k += 1) {
    const better = (votes[k] ?? 0) > (votes[winner] ?? 0);
    const tie = (votes[k] ?? 0) === (votes[winner] ?? 0) && (support[k] ?? 0) > (support[winner] ?? 0);
    if (better || tie) winner = k;
  }
  return { votes, winner };
}
