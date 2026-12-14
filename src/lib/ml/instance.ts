import type { Point } from './classifiers.ts';
import type { LabeledPoint } from './datasets.ts';
import type { Random } from '../random/index.ts';

export const METRIC_IDS = ['euclidiana', 'manhattan', 'chebyshev'] as const;
export type MetricId = (typeof METRIC_IDS)[number];

/** Minkowski distances with p = 2, 1 and infinity. */
export function distance(metric: MetricId, a: Point, b: Point): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  switch (metric) {
    case 'euclidiana':
      return Math.hypot(dx, dy);
    case 'manhattan':
      return dx + dy;
    case 'chebyshev':
      return Math.max(dx, dy);
  }
}

export interface Neighbor {
  index: number;
  distance: number;
}

/** The k nearest training points to the query, nearest first; ties keep the lower index. */
export function nearestNeighbors(
  train: readonly Point[],
  query: Point,
  k: number,
  metric: MetricId = 'euclidiana',
): Neighbor[] {
  return train
    .map((p, index) => ({ index, distance: distance(metric, p, query) }))
    .sort((a, b) => a.distance - b.distance || a.index - b.index)
    .slice(0, Math.max(1, Math.min(k, train.length)));
}

/** Class votes among the k nearest neighbors and the winning class (ties go to the nearest vote). */
export function knnVote(
  train: readonly LabeledPoint[],
  query: Point,
  k: number,
  classes: number,
  metric: MetricId = 'euclidiana',
): { votes: number[]; winner: number; neighbors: Neighbor[] } {
  const neighbors = nearestNeighbors(train, query, k, metric);
  const votes = Array.from({ length: classes }, () => 0);
  for (const n of neighbors) {
    const label = train[n.index]?.label ?? 0;
    votes[label] = (votes[label] ?? 0) + 1;
  }
  const top = Math.max(...votes);
  const winner =
    neighbors.map((n) => train[n.index]?.label ?? 0).find((label) => votes[label] === top) ?? 0;
  return { votes, winner, neighbors };
}

/**
 * Leave-one-out error of kNN for each k in `ks`: each point is classified by
 * the others. It estimates the test error without a separate validation set.
 */
export function leaveOneOutErrors(
  data: readonly LabeledPoint[],
  ks: readonly number[],
  classes: number,
  metric: MetricId = 'euclidiana',
): number[] {
  return ks.map((k) => {
    let errors = 0;
    data.forEach((p, i) => {
      const others = data.filter((_, j) => j !== i);
      if (knnVote(others, p, k, classes, metric).winner !== p.label) errors += 1;
    });
    return errors / Math.max(1, data.length);
  });
}

/** Training error of kNN when each point is allowed to be its own neighbor. */
export function trainingError(
  data: readonly LabeledPoint[],
  k: number,
  classes: number,
  metric: MetricId = 'euclidiana',
): number {
  let errors = 0;
  for (const p of data) if (knnVote(data, p, k, classes, metric).winner !== p.label) errors += 1;
  return errors / Math.max(1, data.length);
}

export interface KdNode {
  /** Index of the point stored at the node. */
  index: number;
  /** Splitting axis: 0 for x, 1 for y. */
  axis: 0 | 1;
  /** Cell of the node: [xmin, xmax, ymin, ymax]. */
  cell: [number, number, number, number];
  depth: number;
  left: KdNode | null;
  right: KdNode | null;
}

/**
 * KD tree built by splitting at the median along alternating axes. Each node
 * keeps its cell, so the partition of the plane can be drawn level by level.
 */
export function buildKdTree(
  points: readonly Point[],
  bounds: [number, number, number, number],
): KdNode | null {
  const build = (
    indices: number[],
    depth: number,
    cell: [number, number, number, number],
  ): KdNode | null => {
    if (indices.length === 0) return null;
    const axis = (depth % 2) as 0 | 1;
    const key = (i: number) => (axis === 0 ? (points[i]?.x ?? 0) : (points[i]?.y ?? 0));
    const sorted = [...indices].sort((a, b) => key(a) - key(b) || a - b);
    const mid = Math.floor(sorted.length / 2);
    const index = sorted[mid] ?? 0;
    const split = key(index);
    const leftCell: [number, number, number, number] =
      axis === 0 ? [cell[0], split, cell[2], cell[3]] : [cell[0], cell[1], cell[2], split];
    const rightCell: [number, number, number, number] =
      axis === 0 ? [split, cell[1], cell[2], cell[3]] : [cell[0], cell[1], split, cell[3]];
    return {
      index,
      axis,
      cell,
      depth,
      left: build(sorted.slice(0, mid), depth + 1, leftCell),
      right: build(sorted.slice(mid + 1), depth + 1, rightCell),
    };
  };
  return build(
    points.map((_, i) => i),
    0,
    bounds,
  );
}

/** Every node of the tree in breadth-first order. */
export function kdNodes(root: KdNode | null): KdNode[] {
  const out: KdNode[] = [];
  const queue: KdNode[] = root ? [root] : [];
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) break;
    out.push(node);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return out;
}

export interface KdSearchStep {
  /** Node visited at this step. */
  index: number;
  /** Best neighbor found so far and its distance. */
  best: number;
  bestDistance: number;
  /** Subtrees skipped because their cell is farther than the best distance. */
  pruned: number;
}

/**
 * Nearest neighbor search in a KD tree, recording each visited node. The far
 * side of a split is explored only if the splitting line is closer than the
 * best distance found, which is what makes the search fast.
 */
export function kdNearest(
  points: readonly Point[],
  root: KdNode | null,
  query: Point,
): KdSearchStep[] {
  const steps: KdSearchStep[] = [];
  let best = -1;
  let bestDistance = Infinity;
  let pruned = 0;
  const visit = (node: KdNode | null) => {
    if (!node) return;
    const p = points[node.index];
    if (!p) return;
    const d = Math.hypot(p.x - query.x, p.y - query.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = node.index;
    }
    steps.push({ index: node.index, best, bestDistance, pruned });
    const diff = node.axis === 0 ? query.x - p.x : query.y - p.y;
    const near = diff < 0 ? node.left : node.right;
    const far = diff < 0 ? node.right : node.left;
    visit(near);
    if (Math.abs(diff) < bestDistance) visit(far);
    else if (far) pruned += kdNodes(far).length;
  };
  visit(root);
  if (steps.length > 0) {
    const last = steps[steps.length - 1];
    if (last) last.pruned = pruned;
  }
  return steps;
}

/** Random hyperplanes through the center of the data, as normal angles, for hashing. */
export function randomHyperplanes(count: number, random: Random): number[] {
  return Array.from({ length: count }, () => random.uniform(0, Math.PI * 2));
}

/** Bit code of a point: one bit per hyperplane, the side of the line through `center`. */
export function lshCode(p: Point, center: Point, angles: readonly number[]): string {
  return angles
    .map((a) => ((p.x - center.x) * Math.cos(a) + (p.y - center.y) * Math.sin(a) >= 0 ? '1' : '0'))
    .join('');
}

/**
 * Approximate nearest neighbor with L hash tables of b bits: the candidates
 * are the points sharing a bucket with the query in some table, and the
 * answer is the nearest candidate. Returns the candidate set and the answer.
 */
export function lshQuery(
  points: readonly Point[],
  query: Point,
  center: Point,
  tables: readonly (readonly number[])[],
): { candidates: number[]; answer: number | null } {
  const candidates = new Set<number>();
  for (const angles of tables) {
    const code = lshCode(query, center, angles);
    points.forEach((p, i) => {
      if (lshCode(p, center, angles) === code) candidates.add(i);
    });
  }
  let answer: number | null = null;
  let bestDistance = Infinity;
  for (const i of candidates) {
    const p = points[i];
    if (!p) continue;
    const d = Math.hypot(p.x - query.x, p.y - query.y);
    if (d < bestDistance) {
      bestDistance = d;
      answer = i;
    }
  }
  return { candidates: [...candidates], answer };
}
