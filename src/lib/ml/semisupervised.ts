import type { Random } from '../random/index.ts';

/** A point of a two-class problem in the plane; label is 0 or 1. */
export interface ClassPoint {
  x: number;
  y: number;
  label: 0 | 1;
}

export const DATASET_IDS = ['lunas', 'manchas', 'diagonal', 'anillos'] as const;
export type DatasetId = (typeof DATASET_IDS)[number];

/** Plot window shared by every dataset, wide enough for the default noise levels. */
export const DATASET_WINDOW = {
  lunas: { x: [-1.6, 2.6], y: [-1.1, 1.6] },
  manchas: { x: [-3, 3], y: [-2.4, 2.4] },
  diagonal: { x: [-3, 3], y: [-3, 3] },
  anillos: { x: [-2.2, 2.2], y: [-2.2, 2.2] },
} as const satisfies Record<
  DatasetId,
  { x: readonly [number, number]; y: readonly [number, number] }
>;

/**
 * Generates n points split evenly between two classes. "lunas" are two
 * interleaved half circles, "manchas" two Gaussian clouds side by side,
 * "diagonal" two clouds on the diagonal (each coordinate alone separates
 * them, which co-training needs) and "anillos" a disk inside a ring.
 */
export function makeDataset(id: DatasetId, n: number, noise: number, random: Random): ClassPoint[] {
  const points: ClassPoint[] = [];
  for (let i = 0; i < n; i += 1) {
    const label: 0 | 1 = i % 2 === 0 ? 0 : 1;
    let x: number;
    let y: number;
    if (id === 'lunas') {
      const t = random.uniform(0, Math.PI);
      x = label === 0 ? Math.cos(t) : 1 - Math.cos(t);
      y = label === 0 ? Math.sin(t) : 0.5 - Math.sin(t);
      x += random.normal(0, noise);
      y += random.normal(0, noise);
    } else if (id === 'manchas') {
      x = random.normal(label === 0 ? -1 : 1, 0.6 + noise);
      y = random.normal(0, 0.6 + noise);
    } else if (id === 'diagonal') {
      x = random.normal(label === 0 ? -1 : 1, 0.5 + noise);
      y = random.normal(label === 0 ? -1 : 1, 0.5 + noise);
    } else {
      const angle = random.uniform(0, 2 * Math.PI);
      const radius =
        (label === 0 ? random.uniform(0, 0.8) : random.uniform(1.3, 1.9)) + random.normal(0, noise);
      x = radius * Math.cos(angle);
      y = radius * Math.sin(angle);
    }
    points.push({ x, y, label });
  }
  return points;
}

/** Inverse distance weight; the offset keeps a coincident neighbor from dominating with infinite weight. */
const WEIGHT_OFFSET = 0.05;

/**
 * Probability of class 1 at (qx, qy) from the k nearest labeled points,
 * weighted by inverse distance. With `balanced`, each vote is also divided
 * by the size of its class in the training set, so a class that dominates
 * the labeled points does not win only by being more numerous. With no
 * labeled points it returns 0.5.
 */
export function knnProbability(
  train: readonly { x: number; y: number; label: 0 | 1 }[],
  qx: number,
  qy: number,
  k: number,
  balanced = false,
): number {
  if (train.length === 0) return 0.5;
  const ones = train.filter((p) => p.label === 1).length;
  const classWeight = (label: 0 | 1) => {
    if (!balanced) return 1;
    const size = label === 1 ? ones : train.length - ones;
    return size > 0 ? 1 / size : 0;
  };
  const neighbors = train
    .map((p) => ({ d: Math.hypot(p.x - qx, p.y - qy), label: p.label }))
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.max(1, Math.min(k, train.length)));
  let weight = 0;
  let positive = 0;
  for (const neighbor of neighbors) {
    const w = classWeight(neighbor.label) / (neighbor.d + WEIGHT_OFFSET);
    weight += w;
    positive += w * neighbor.label;
  }
  return weight > 0 ? positive / weight : 0.5;
}

/** Variance used for a class with a single point, and floor that keeps the model finite. */
const DEFAULT_VARIANCE = 1;
const MIN_VARIANCE = 0.01;

/** One-dimensional Gaussian classifier with a shared variance (linear discriminant on one coordinate). */
export interface Gaussian1d {
  mean0: number;
  mean1: number;
  variance: number;
  /** Log odds of class 1 at v; its sign gives the class and its size the confidence. */
  logOdds: (v: number) => number;
  /** Point where the two classes are equally likely. */
  boundary: number;
}

/**
 * Fits the classifier of one view in co-training: class means and the pooled
 * variance, with equal priors. The log odds are linear in v, so the most
 * confident points are the most extreme ones on either side of the boundary.
 */
export function fitGaussian1d(train: readonly { v: number; label: 0 | 1 }[]): Gaussian1d {
  const groups = [0, 1].map((label) => train.filter((p) => p.label === label).map((p) => p.v));
  const means = groups.map((g) => (g.length ? g.reduce((s, v) => s + v, 0) / g.length : 0));
  let squares = 0;
  groups.forEach((g, c) => {
    for (const v of g) squares += (v - (means[c] ?? 0)) ** 2;
  });
  const dof = train.length - 2;
  const variance = dof > 0 ? Math.max(MIN_VARIANCE, squares / dof) : DEFAULT_VARIANCE;
  const mean0 = means[0] ?? 0;
  const mean1 = means[1] ?? 0;
  const boundary = (mean0 + mean1) / 2;
  const slope = (mean1 - mean0) / variance;
  return { mean0, mean1, variance, boundary, logOdds: (v) => slope * (v - boundary) };
}

export function logistic(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/** Fraction of points whose true label matches the prediction (probability at least 0.5 means class 1). */
export function accuracyOf(
  points: readonly ClassPoint[],
  probability: (p: ClassPoint) => number,
): number {
  if (points.length === 0) return 0;
  let right = 0;
  for (const p of points) if ((probability(p) >= 0.5 ? 1 : 0) === p.label) right += 1;
  return right / points.length;
}

/** Known label (0 or 1) or null for an unlabeled point. */
export type MaybeLabel = 0 | 1 | null;

/** Indices of `count` points per class to reveal as the initial labeled set, chosen at random. */
export function initialLabeled(
  points: readonly ClassPoint[],
  perClass: number,
  random: Random,
): number[] {
  const chosen: number[] = [];
  for (const label of [0, 1] as const) {
    const pool = points.map((p, i) => (p.label === label ? i : -1)).filter((i) => i >= 0);
    for (let j = 0; j < perClass && pool.length > 0; j += 1) {
      const pick = random.int(0, pool.length - 1);
      chosen.push(pool[pick] ?? 0);
      pool.splice(pick, 1);
    }
  }
  return chosen;
}

export function trainingSet(points: readonly ClassPoint[], labels: readonly MaybeLabel[]) {
  const train: ClassPoint[] = [];
  labels.forEach((label, i) => {
    const p = points[i];
    if (label !== null && p) train.push({ x: p.x, y: p.y, label });
  });
  return train;
}

export interface SelfTrainingRound {
  labels: MaybeLabel[];
  /** Indices labeled in this round. */
  added: number[];
}

/**
 * One round of self-training: the classifier trained on the current labels
 * predicts every unlabeled point, and the points whose confidence
 * max(p, 1 - p) reaches the threshold receive the predicted label. At most
 * `perRound` of the most confident points are added, half for each predicted
 * class, so the labeled set grows gradually from the regions the model is
 * sure about without one class taking over the training set.
 */
export function selfTrainingRound(
  points: readonly ClassPoint[],
  labels: readonly MaybeLabel[],
  k: number,
  threshold: number,
  perRound: number,
): SelfTrainingRound {
  const train = trainingSet(points, labels);
  const candidates: { i: number; confidence: number; label: 0 | 1 }[] = [];
  points.forEach((p, i) => {
    if (labels[i] !== null) return;
    const prob = knnProbability(train, p.x, p.y, k, true);
    const confidence = Math.max(prob, 1 - prob);
    if (confidence >= threshold) candidates.push({ i, confidence, label: prob >= 0.5 ? 1 : 0 });
  });
  candidates.sort((a, b) => b.confidence - a.confidence || a.i - b.i);
  const next = [...labels];
  const added: number[] = [];
  const quota = Math.max(1, Math.floor(perRound / 2));
  for (const label of [0, 1] as const) {
    for (const candidate of candidates.filter((c) => c.label === label).slice(0, quota)) {
      next[candidate.i] = candidate.label;
      added.push(candidate.i);
    }
  }
  return { labels: next, added };
}

export interface SimilarityGraph {
  /** Symmetric weights; weights[i] lists the neighbors of i with their weight. */
  neighbors: { j: number; w: number }[][];
}

/**
 * k-nearest-neighbor graph with Gaussian weights exp(-d^2 / (2 sigma^2)),
 * symmetrized so that an edge exists when either point is among the k
 * nearest of the other.
 */
export function similarityGraph(
  points: readonly { x: number; y: number }[],
  k: number,
  sigma: number,
): SimilarityGraph {
  const n = points.length;
  const maps = Array.from({ length: n }, () => new Map<number, number>());
  points.forEach((p, i) => {
    const nearest = points
      .map((q, j) => ({ j, d: Math.hypot(p.x - q.x, p.y - q.y) }))
      .filter((entry) => entry.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, k);
    for (const { j, d } of nearest) {
      const w = Math.exp((-d * d) / (2 * sigma * sigma));
      maps[i]?.set(j, w);
      maps[j]?.set(i, w);
    }
  });
  return { neighbors: maps.map((map) => [...map].map(([j, w]) => ({ j, w }))) };
}

/**
 * One iteration of label propagation: every unlabeled score becomes the
 * weighted average of its neighbors' scores, and labeled points are clamped
 * back to their labels. Scores are probabilities of class 1; isolated
 * unlabeled points keep their value.
 */
export function propagateOnce(
  graph: SimilarityGraph,
  scores: readonly number[],
  labels: readonly MaybeLabel[],
): number[] {
  return scores.map((score, i) => {
    const label = labels[i];
    if (label !== null && label !== undefined) return label;
    const edges = graph.neighbors[i] ?? [];
    let total = 0;
    let weight = 0;
    for (const { j, w } of edges) {
      total += w * (scores[j] ?? 0.5);
      weight += w;
    }
    return weight > 0 ? total / weight : score;
  });
}

/** Initial scores: labeled points at their label, the rest at the uninformative 0.5. */
export function initialScores(labels: readonly MaybeLabel[]): number[] {
  return labels.map((label) => (label === null ? 0.5 : label));
}

/** Largest change between two score vectors, used as the convergence criterion. */
export function maxChange(a: readonly number[], b: readonly number[]): number {
  let change = 0;
  a.forEach((value, i) => {
    change = Math.max(change, Math.abs(value - (b[i] ?? 0)));
  });
  return change;
}

export interface CoTrainingRound {
  labels: MaybeLabel[];
  /** Point labeled by the classifier that sees only x, and by the one that sees only y. */
  byX: number | null;
  byY: number | null;
}

/**
 * One round of co-training with two views: a Gaussian classifier that sees
 * only the x coordinate and one that sees only y. Each labels the unlabeled
 * point with the largest log odds in absolute value, the one it is most sure
 * about, and that label trains both, so what one view learns becomes
 * training data for the other.
 */
export function coTrainingRound(
  points: readonly ClassPoint[],
  labels: readonly MaybeLabel[],
): CoTrainingRound {
  const next = [...labels];
  const pick = (view: 'x' | 'y') => {
    const model = fitGaussian1d(
      trainingSet(points, next).map((p) => ({ v: p[view], label: p.label })),
    );
    let best = -1;
    let bestScore = -1;
    let bestLabel: 0 | 1 = 0;
    points.forEach((p, i) => {
      if (next[i] !== null) return;
      const z = model.logOdds(p[view]);
      if (Math.abs(z) > bestScore) {
        best = i;
        bestScore = Math.abs(z);
        bestLabel = z >= 0 ? 1 : 0;
      }
    });
    if (best >= 0) next[best] = bestLabel;
    return best >= 0 ? best : null;
  };
  const byX = pick('x');
  const byY = pick('y');
  return { labels: next, byX, byY };
}

export type QueryStrategy = 'incertidumbre' | 'azar';

/**
 * Next point to ask an oracle about. Uncertainty sampling picks the
 * unlabeled point whose predicted probability is closest to 0.5; the random
 * strategy picks any unlabeled point.
 */
export function nextQuery(
  points: readonly ClassPoint[],
  labeled: ReadonlySet<number>,
  k: number,
  strategy: QueryStrategy,
  random: Random,
): number | null {
  const pool = points.map((_, i) => i).filter((i) => !labeled.has(i));
  if (pool.length === 0) return null;
  if (strategy === 'azar') return pool[random.int(0, pool.length - 1)] ?? null;
  const train = [...labeled].map((i) => points[i]).filter((p): p is ClassPoint => p !== undefined);
  let best = pool[0] ?? null;
  let bestMargin = Infinity;
  for (const i of pool) {
    const p = points[i];
    if (!p) continue;
    const margin = Math.abs(knnProbability(train, p.x, p.y, k) - 0.5);
    if (margin < bestMargin) {
      bestMargin = margin;
      best = i;
    }
  }
  return best;
}

/** A labeling function: votes 0 or 1 for the points it covers and abstains (null) elsewhere. */
export interface LabelingFunction {
  name: string;
  vote: (p: { x: number; y: number }) => MaybeLabel;
}

/**
 * Heuristic rules for the two-cloud dataset: two precise rules on x that
 * abstain near the middle, a looser rule on y, and a broad rule that covers
 * everything and errs often.
 */
export const LABELING_FUNCTIONS: readonly LabelingFunction[] = [
  { name: 'x > 0.8 vota 1', vote: (p) => (p.x > 0.8 ? 1 : null) },
  { name: 'x < -0.8 vota 0', vote: (p) => (p.x < -0.8 ? 0 : null) },
  { name: 'y > 0.6 vota 1', vote: (p) => (p.y > 0.6 ? 1 : null) },
  { name: 'x + y > 0 vota 1, si no 0', vote: (p) => (p.x + p.y > 0 ? 1 : 0) },
];

export interface LabelingFunctionStats {
  coverage: number;
  /** Accuracy on the points it covers; NaN when it covers none. */
  accuracy: number;
}

export function labelingStats(
  points: readonly ClassPoint[],
  lf: LabelingFunction,
): LabelingFunctionStats {
  let covered = 0;
  let right = 0;
  for (const p of points) {
    const vote = lf.vote(p);
    if (vote === null) continue;
    covered += 1;
    if (vote === p.label) right += 1;
  }
  return {
    coverage: points.length ? covered / points.length : 0,
    accuracy: covered ? right / covered : Number.NaN,
  };
}

/**
 * Combines the votes. The majority vote counts each non abstaining vote once;
 * the weighted vote gives each function the log odds of its accuracy,
 * log(a / (1 - a)), which is the optimal weighting when the functions err
 * independently. Ties and full abstention return null.
 */
export function combineVotes(
  votes: readonly MaybeLabel[],
  weights: readonly number[] | null,
): MaybeLabel {
  let score = 0;
  let any = false;
  votes.forEach((vote, i) => {
    if (vote === null) return;
    any = true;
    const w = weights ? (weights[i] ?? 0) : 1;
    score += vote === 1 ? w : -w;
  });
  if (!any || Math.abs(score) < 1e-12) return null;
  return score > 0 ? 1 : 0;
}

/** Log odds weight of an accuracy, clipped so a perfect or useless rule stays finite. */
export function logOddsWeight(accuracy: number): number {
  const a = Math.min(0.99, Math.max(0.01, Number.isNaN(accuracy) ? 0.5 : accuracy));
  return Math.log(a / (1 - a));
}
