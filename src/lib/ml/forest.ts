import { Random } from '../random/index.ts';
import { twoMoons } from './datasets.ts';

/**
 * Classification trees (CART), random forests and AdaBoost for two classes
 * (labels 0 and 1). Every tree is grown on weighted samples: a bootstrap
 * sample is a vector of multiplicities and AdaBoost passes its weights, so a
 * single tree builder serves the three methods.
 */

export type Criterion = 'gini' | 'entropia';

export interface TreeOptions {
  /** Deepest level allowed; the root has depth 0. */
  maxDepth: number;
  /** Minimum total weight in each child of a split. */
  minLeaf: number;
  /** Number of variables drawn at random and examined at each split. */
  mtry: number;
  criterion?: Criterion;
}

/** Axis-aligned box of the feature space reached by a node; infinite where no cut applies. */
export interface Region {
  low: number[];
  high: number[];
}

interface NodeBase {
  /** Position of the node in the order the tree was grown (root = 0). */
  id: number;
  depth: number;
  /** Total weight of the training samples that reach the node. */
  weight: number;
  /** Weighted fraction of class 1 in the node. */
  p1: number;
  impurity: number;
  region: Region;
}

export interface LeafNode extends NodeBase {
  kind: 'hoja';
}

export interface SplitNode extends NodeBase {
  kind: 'corte';
  feature: number;
  threshold: number;
  /** Variables examined at this split, in the order they were drawn. */
  candidates: number[];
  /** Weighted impurity decrease: weight x impurity of the node minus that of the children. */
  decrease: number;
  left: TreeNode;
  right: TreeNode;
}

export type TreeNode = LeafNode | SplitNode;

/** Smallest impurity decrease that counts as an improvement; protects against rounding noise. */
const MIN_DECREASE = 1e-12;

export function impurity(p1: number, criterion: Criterion = 'gini'): number {
  if (p1 <= 0 || p1 >= 1) return 0;
  if (criterion === 'gini') return 2 * p1 * (1 - p1);
  return -(p1 * Math.log2(p1) + (1 - p1) * Math.log2(1 - p1));
}

/** The first `count` entries of a random permutation of 0, ..., p - 1 (all of them, in order, when count >= p). */
export function drawFeatures(p: number, count: number, random: Random): number[] {
  const order = Array.from({ length: p }, (_, i) => i);
  if (count >= p) return order;
  for (let i = 0; i < count; i += 1) {
    const j = random.int(i, p - 1);
    const swap = order[i] ?? 0;
    order[i] = order[j] ?? 0;
    order[j] = swap;
  }
  return order.slice(0, Math.max(1, count));
}

interface BestSplit {
  feature: number;
  threshold: number;
  decrease: number;
  left: number[];
  right: number[];
}

/**
 * Grows a classification tree on the samples with positive weight. Each
 * split examines `mtry` variables drawn at random and keeps the cut with the
 * largest weighted impurity decrease among midpoints between consecutive
 * distinct values. A node becomes a leaf when it is pure, reaches the maximum
 * depth or admits no cut that leaves `minLeaf` weight on both sides.
 */
export function growTree(
  X: readonly (readonly number[])[],
  y: readonly number[],
  weights: readonly number[],
  options: TreeOptions,
  random: Random,
): TreeNode {
  const p = X[0]?.length ?? 0;
  const criterion = options.criterion ?? 'gini';
  let nextId = 0;

  const grow = (indices: number[], depth: number, region: Region): TreeNode => {
    let total = 0;
    let ones = 0;
    for (const i of indices) {
      const w = weights[i] ?? 0;
      total += w;
      if (y[i] === 1) ones += w;
    }
    const p1 = total > 0 ? ones / total : 0;
    const nodeImpurity = impurity(p1, criterion);
    const base = { id: nextId, depth, weight: total, p1, impurity: nodeImpurity, region };
    nextId += 1;
    if (
      depth >= options.maxDepth ||
      nodeImpurity === 0 ||
      total < 2 * options.minLeaf ||
      indices.length < 2
    ) {
      return { kind: 'hoja', ...base };
    }
    const candidates = drawFeatures(p, options.mtry, random);
    let best: BestSplit | null = null;
    for (const feature of candidates) {
      const sorted = [...indices].sort(
        (a, b) => (X[a]?.[feature] ?? 0) - (X[b]?.[feature] ?? 0) || a - b,
      );
      let leftWeight = 0;
      let leftOnes = 0;
      for (let k = 0; k < sorted.length - 1; k += 1) {
        const i = sorted[k] ?? 0;
        const w = weights[i] ?? 0;
        leftWeight += w;
        if (y[i] === 1) leftOnes += w;
        const value = X[i]?.[feature] ?? 0;
        const nextValue = X[sorted[k + 1] ?? 0]?.[feature] ?? 0;
        if (nextValue <= value) continue;
        const rightWeight = total - leftWeight;
        if (leftWeight < options.minLeaf || rightWeight < options.minLeaf) continue;
        if (leftWeight <= 0 || rightWeight <= 0) continue;
        const children =
          leftWeight * impurity(leftOnes / leftWeight, criterion) +
          rightWeight * impurity((ones - leftOnes) / rightWeight, criterion);
        const decrease = total * nodeImpurity - children;
        if (decrease > MIN_DECREASE && (best === null || decrease > best.decrease)) {
          best = {
            feature,
            threshold: (value + nextValue) / 2,
            decrease,
            left: sorted.slice(0, k + 1),
            right: sorted.slice(k + 1),
          };
        }
      }
    }
    if (best === null) return { kind: 'hoja', ...base };
    const leftRegion: Region = { low: [...region.low], high: [...region.high] };
    const rightRegion: Region = { low: [...region.low], high: [...region.high] };
    leftRegion.high[best.feature] = best.threshold;
    rightRegion.low[best.feature] = best.threshold;
    const left = grow(best.left, depth + 1, leftRegion);
    const right = grow(best.right, depth + 1, rightRegion);
    return {
      kind: 'corte',
      ...base,
      feature: best.feature,
      threshold: best.threshold,
      candidates,
      decrease: best.decrease,
      left,
      right,
    };
  };

  const indices = weights.map((w, i) => (w > 0 ? i : -1)).filter((i) => i >= 0);
  const unbounded: Region = {
    low: Array.from({ length: p }, () => Number.NEGATIVE_INFINITY),
    high: Array.from({ length: p }, () => Number.POSITIVE_INFINITY),
  };
  return grow(indices, 0, unbounded);
}

export function leafOf(tree: TreeNode, x: readonly number[]): LeafNode {
  let node = tree;
  while (node.kind === 'corte') {
    node = (x[node.feature] ?? 0) <= node.threshold ? node.left : node.right;
  }
  return node;
}

/** Class voted by a tree: the weighted majority of its leaf (class 1 on an exact tie). */
export function treeVote(tree: TreeNode, x: readonly number[]): 0 | 1 {
  return leafOf(tree, x).p1 >= 0.5 ? 1 : 0;
}

/** Split nodes in the order they were grown. */
export function splitsOf(tree: TreeNode): SplitNode[] {
  const splits: SplitNode[] = [];
  const visit = (node: TreeNode) => {
    if (node.kind !== 'corte') return;
    splits.push(node);
    visit(node.left);
    visit(node.right);
  };
  visit(tree);
  return splits.sort((a, b) => a.id - b.id);
}

export function leavesOf(tree: TreeNode): LeafNode[] {
  const leaves: LeafNode[] = [];
  const visit = (node: TreeNode) => {
    if (node.kind === 'hoja') leaves.push(node);
    else {
      visit(node.left);
      visit(node.right);
    }
  };
  visit(tree);
  return leaves;
}

export function treeDepth(tree: TreeNode): number {
  return tree.kind === 'hoja' ? tree.depth : Math.max(treeDepth(tree.left), treeDepth(tree.right));
}

export interface ForestOptions extends TreeOptions {
  trees: number;
}

export interface Forest {
  trees: TreeNode[];
  /** inBag[t][i]: times sample i was drawn in the bootstrap sample of tree t (0 = out of bag). */
  inBag: number[][];
}

/** Seed of tree t; tree t is the same whatever the total number of trees, so forests nest. */
export function treeSeed(seed: number, t: number): number {
  return (seed ^ Math.imul(t + 1, 0x9e3779b1)) >>> 0;
}

/** n draws with replacement from n samples, as multiplicities. */
export function bootstrapCounts(n: number, random: Random): number[] {
  const counts = Array.from({ length: n }, () => 0);
  for (let k = 0; k < n; k += 1) {
    const i = random.int(0, n - 1);
    counts[i] = (counts[i] ?? 0) + 1;
  }
  return counts;
}

/**
 * Random forest: tree t is grown on a bootstrap sample drawn with its own
 * seed and examines `mtry` random variables at each split.
 */
export function growForest(
  X: readonly (readonly number[])[],
  y: readonly number[],
  options: ForestOptions,
  seed: number,
): Forest {
  const trees: TreeNode[] = [];
  const inBag: number[][] = [];
  for (let t = 0; t < options.trees; t += 1) {
    const random = new Random(treeSeed(seed, t));
    const counts = bootstrapCounts(y.length, random);
    inBag.push(counts);
    trees.push(growTree(X, y, counts, options, random));
  }
  return { trees, inBag };
}

/** Fraction of the first `count` trees that vote for class 1. */
export function forestVoteShare(
  trees: readonly TreeNode[],
  x: readonly number[],
  count = trees.length,
): number {
  const used = Math.min(count, trees.length);
  if (used === 0) return 0.5;
  let ones = 0;
  for (let t = 0; t < used; t += 1) ones += treeVote(trees[t] as TreeNode, x);
  return ones / used;
}

/** Majority vote of the first `count` trees; a tie goes to class 1, as in a single leaf. */
export function forestPredict(
  trees: readonly TreeNode[],
  x: readonly number[],
  count = trees.length,
): 0 | 1 {
  return forestVoteShare(trees, x, count) >= 0.5 ? 1 : 0;
}

export function errorRate(
  X: readonly (readonly number[])[],
  y: readonly number[],
  predict: (x: readonly number[]) => number,
): number {
  if (y.length === 0) return 0;
  let wrong = 0;
  X.forEach((x, i) => {
    if (predict(x) !== y[i]) wrong += 1;
  });
  return wrong / y.length;
}

/** Test error of the forest made of the first b trees, for b = 1, ..., T. */
export function errorByTrees(
  trees: readonly TreeNode[],
  X: readonly (readonly number[])[],
  y: readonly number[],
): number[] {
  const ones = X.map(() => 0);
  return trees.map((tree, t) => {
    let wrong = 0;
    X.forEach((x, i) => {
      ones[i] = (ones[i] ?? 0) + treeVote(tree, x);
      const prediction = (ones[i] ?? 0) / (t + 1) >= 0.5 ? 1 : 0;
      if (prediction !== y[i]) wrong += 1;
    });
    return y.length > 0 ? wrong / y.length : 0;
  });
}

export interface OutOfBag {
  /** Out-of-bag error after b trees, for b = 1, ..., T (samples never out of bag are skipped). */
  errors: number[];
  /** Samples with at least one out-of-bag vote after b trees. */
  covered: number[];
  /** Out-of-bag votes for class 1 and number of out-of-bag trees of each sample after all T trees. */
  ones: number[];
  votes: number[];
}

/**
 * Out-of-bag estimate: each training sample is predicted only by the trees
 * whose bootstrap sample left it out, and the error is averaged over the
 * samples that have at least one such tree.
 */
export function outOfBag(
  forest: Forest,
  X: readonly (readonly number[])[],
  y: readonly number[],
): OutOfBag {
  const ones = y.map(() => 0);
  const votes = y.map(() => 0);
  const errors: number[] = [];
  const covered: number[] = [];
  forest.trees.forEach((tree, t) => {
    const counts = forest.inBag[t] ?? [];
    X.forEach((x, i) => {
      if ((counts[i] ?? 0) > 0) return;
      votes[i] = (votes[i] ?? 0) + 1;
      ones[i] = (ones[i] ?? 0) + treeVote(tree, x);
    });
    let wrong = 0;
    let n = 0;
    y.forEach((label, i) => {
      const v = votes[i] ?? 0;
      if (v === 0) return;
      n += 1;
      const prediction = (ones[i] ?? 0) / v >= 0.5 ? 1 : 0;
      if (prediction !== label) wrong += 1;
    });
    errors.push(n > 0 ? wrong / n : 0);
    covered.push(n);
  });
  return { errors, covered, ones, votes };
}

/**
 * Mean decrease in impurity: for each variable, the weighted impurity
 * decrease of its splits divided by the root weight of the tree, averaged
 * over the trees and normalized to sum 1.
 */
export function impurityImportance(trees: readonly TreeNode[], p: number): number[] {
  const totals = Array.from({ length: p }, () => 0);
  for (const tree of trees) {
    if (tree.weight <= 0) continue;
    for (const split of splitsOf(tree)) {
      totals[split.feature] = (totals[split.feature] ?? 0) + split.decrease / tree.weight;
    }
  }
  const sum = totals.reduce((a, b) => a + b, 0);
  return totals.map((value) => (sum > 0 ? value / sum : 0));
}

/**
 * Permutation importance on a test set: the increase of the forest's test
 * error when the column of one variable is shuffled, averaged over `repeats`
 * shuffles. A variable the forest does not use gets 0.
 */
export function permutationImportance(
  trees: readonly TreeNode[],
  X: readonly (readonly number[])[],
  y: readonly number[],
  repeats: number,
  seed: number,
): { base: number; increase: number[] } {
  const p = X[0]?.length ?? 0;
  const base = errorRate(X, y, (x) => forestPredict(trees, x));
  const random = new Random(seed);
  const increase = Array.from({ length: p }, (_, j) => {
    let sum = 0;
    for (let r = 0; r < repeats; r += 1) {
      const column = random.shuffle(X.map((x) => x[j] ?? 0));
      const shuffled = X.map((x, i) => x.map((v, k) => (k === j ? (column[i] ?? 0) : v)));
      sum += errorRate(shuffled, y, (x) => forestPredict(trees, x)) - base;
    }
    return repeats > 0 ? sum / repeats : 0;
  });
  return { base, increase };
}

export interface Boosting {
  trees: TreeNode[];
  alphas: number[];
}

/** Largest vote weight, used when a weak learner classifies its weighted sample perfectly. */
const MAX_ALPHA = 5;

/**
 * Discrete AdaBoost with shallow trees: each round fits a tree to the
 * weighted sample, gives it the vote alpha = ln((1 - e) / e) / 2 from its
 * weighted error e and multiplies the weight of the misclassified samples by
 * e^(2 alpha) before normalizing.
 */
export function adaBoost(
  X: readonly (readonly number[])[],
  y: readonly number[],
  rounds: number,
  depth: number,
): Boosting {
  const n = y.length;
  const p = X[0]?.length ?? 0;
  let weights = y.map(() => 1 / n);
  const trees: TreeNode[] = [];
  const alphas: number[] = [];
  const random = new Random(0);
  for (let r = 0; r < rounds; r += 1) {
    const tree = growTree(X, y, weights, { maxDepth: depth, minLeaf: 0, mtry: p }, random);
    let error = 0;
    const wrong = X.map((x, i) => treeVote(tree, x) !== y[i]);
    wrong.forEach((isWrong, i) => {
      if (isWrong) error += weights[i] ?? 0;
    });
    if (error >= 0.5) break;
    const alpha = error <= 0 ? MAX_ALPHA : Math.min(MAX_ALPHA, 0.5 * Math.log((1 - error) / error));
    trees.push(tree);
    alphas.push(alpha);
    if (error <= 0) break;
    weights = weights.map((w, i) => w * Math.exp(wrong[i] ? alpha : -alpha));
    const total = weights.reduce((a, b) => a + b, 0);
    weights = weights.map((w) => w / total);
  }
  return { trees, alphas };
}

/** Weighted vote of the boosted trees, in [-1, 1]; positive means class 1. */
export function boostingScore(model: Boosting, x: readonly number[]): number {
  let score = 0;
  let total = 0;
  model.trees.forEach((tree, t) => {
    const alpha = model.alphas[t] ?? 0;
    score += alpha * (treeVote(tree, x) === 1 ? 1 : -1);
    total += alpha;
  });
  return total > 0 ? score / total : 0;
}

export const FOREST_DATASETS = ['lunas', 'circulo', 'tablero', 'diagonal'] as const;
export type ForestDatasetId = (typeof FOREST_DATASETS)[number];

/**
 * Extra columns appended after the two plotted variables: pure continuous
 * noise, binary noise, or a noisy copy of x1 (correlated with an informative variable).
 */
export const EXTRA_KINDS = ['ruido', 'ruido-binario', 'copia-x1'] as const;
export type ExtraKind = (typeof EXTRA_KINDS)[number];

export const FOREST_WINDOWS: Record<
  ForestDatasetId,
  { x: readonly [number, number]; y: readonly [number, number] }
> = {
  lunas: { x: [-1.6, 2.6], y: [-1.2, 1.7] },
  circulo: { x: [-1.5, 1.5], y: [-1.5, 1.5] },
  tablero: { x: [-1.5, 1.5], y: [-1.5, 1.5] },
  diagonal: { x: [-1.5, 1.5], y: [-1.5, 1.5] },
};

export interface ForestData {
  X: number[][];
  y: number[];
}

/** Radius whose disc covers half of the square [-1.2, 1.2]^2, so both classes have similar size. */
const CIRCLE_RADIUS = Math.sqrt((2.4 * 2.4) / (2 * Math.PI));
/** Standard deviation of the noisy copy of x1. */
const COPY_NOISE = 0.3;

function basePoint(id: ForestDatasetId, random: Random, noise: number): [number, number, number] {
  const u = random.uniform(-1.2, 1.2);
  const v = random.uniform(-1.2, 1.2);
  let label: number;
  if (id === 'circulo') label = u * u + v * v < CIRCLE_RADIUS * CIRCLE_RADIUS ? 1 : 0;
  else if (id === 'tablero') label = u * v > 0 ? 1 : 0;
  else label = v > u ? 1 : 0;
  return [u + random.normal(0, noise), v + random.normal(0, noise), label];
}

/** n labeled points of a two-class problem with the requested extra columns. */
export function forestDataset(
  id: ForestDatasetId,
  n: number,
  noise: number,
  extras: readonly ExtraKind[],
  random: Random,
): ForestData {
  const rows: [number, number, number][] =
    id === 'lunas'
      ? twoMoons(random, n, noise).map((point) => [point.x, point.y, point.label])
      : Array.from({ length: n }, () => basePoint(id, random, noise));
  const X = rows.map(([a, b]) => [
    a,
    b,
    ...extras.map((kind) => {
      if (kind === 'ruido') return random.normal(0, 1);
      if (kind === 'ruido-binario') return random.bernoulli(0.5) ? 1 : 0;
      return a + random.normal(0, COPY_NOISE);
    }),
  ]);
  return { X, y: rows.map((row) => row[2]) };
}
