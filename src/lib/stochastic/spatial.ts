import type { Random } from '../random/index.ts';

export interface Point2 {
  x: number;
  y: number;
}

/**
 * Homogeneous Poisson process with intensity `rate` (points per unit area) on
 * [0, width] x [0, height]: a Poisson(rate * area) count of uniform points.
 */
export function poissonPattern(
  rate: number,
  width: number,
  height: number,
  random: Random,
): Point2[] {
  const count = random.poisson(rate * width * height);
  return Array.from({ length: count }, () => ({
    x: random.uniform(0, width),
    y: random.uniform(0, height),
  }));
}

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/**
 * Thomas cluster process on a torus: Poisson parents with intensity
 * parentRate, each with Poisson(meanChildren) children displaced by
 * independent N(0, sigma^2) offsets in each coordinate. Parents are not kept.
 * The intensity is parentRate * meanChildren.
 */
export function thomasPattern(
  parentRate: number,
  meanChildren: number,
  sigma: number,
  width: number,
  height: number,
  random: Random,
): Point2[] {
  const points: Point2[] = [];
  for (const parent of poissonPattern(parentRate, width, height, random)) {
    const children = random.poisson(meanChildren);
    for (let k = 0; k < children; k += 1) {
      points.push({
        x: wrap(parent.x + random.normal(0, sigma), width),
        y: wrap(parent.y + random.normal(0, sigma), height),
      });
    }
  }
  return points;
}

/** Distance on the torus [0, width) x [0, height), which removes edge effects. */
export function torusDistance(a: Point2, b: Point2, width: number, height: number): number {
  let dx = Math.abs(a.x - b.x);
  let dy = Math.abs(a.y - b.y);
  dx = Math.min(dx, width - dx);
  dy = Math.min(dy, height - dy);
  return Math.hypot(dx, dy);
}

/**
 * Simple sequential inhibition: `count` points proposed uniformly, each
 * rejected if it falls closer than `radius` to an accepted one (torus
 * distance). Produces regular patterns; gives up after maxTries proposals.
 */
export function inhibitionPattern(
  count: number,
  radius: number,
  width: number,
  height: number,
  random: Random,
  maxTries = 20000,
): Point2[] {
  const points: Point2[] = [];
  for (let tries = 0; points.length < count && tries < maxTries; tries += 1) {
    const candidate = { x: random.uniform(0, width), y: random.uniform(0, height) };
    if (points.every((point) => torusDistance(point, candidate, width, height) >= radius))
      points.push(candidate);
  }
  return points;
}

/** Distance from each point to its nearest neighbor (torus). */
export function nearestNeighborDistances(
  points: readonly Point2[],
  width: number,
  height: number,
): number[] {
  return points.map((point, i) => {
    let best = Infinity;
    points.forEach((other, j) => {
      if (i !== j) best = Math.min(best, torusDistance(point, other, width, height));
    });
    return best;
  });
}

/** Nearest-neighbor distance CDF of a Poisson process: G(r) = 1 - exp(-lambda pi r^2). */
export function poissonNearestNeighborCdf(rate: number, r: number): number {
  return 1 - Math.exp(-rate * Math.PI * r * r);
}

/** Mean nearest-neighbor distance of a Poisson process: 1 / (2 sqrt(lambda)). */
export function poissonMeanNearestNeighbor(rate: number): number {
  return 1 / (2 * Math.sqrt(rate));
}

/**
 * Ripley's K function on the torus: K(r) = area / (n (n - 1)) times the
 * number of ordered pairs closer than r. For a Poisson process K(r) = pi r^2.
 */
export function ripleyK(
  points: readonly Point2[],
  radii: readonly number[],
  width: number,
  height: number,
): number[] {
  const n = points.length;
  if (n < 2) return radii.map(() => 0);
  const distances: number[] = [];
  for (let i = 0; i < n; i += 1)
    for (let j = i + 1; j < n; j += 1) {
      const a = points[i];
      const b = points[j];
      if (a && b) distances.push(torusDistance(a, b, width, height));
    }
  distances.sort((a, b) => a - b);
  const area = width * height;
  return radii.map((r) => {
    let lo = 0;
    let hi = distances.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((distances[mid] ?? Infinity) <= r) lo = mid + 1;
      else hi = mid;
    }
    return (area * 2 * lo) / (n * (n - 1));
  });
}

/** Besag's L function sqrt(K(r) / pi), equal to r for a Poisson process. */
export function besagL(k: number): number {
  return Math.sqrt(Math.max(0, k) / Math.PI);
}

/** Counts of points in a grid of cells x cells quadrats covering the window, row by row. */
export function quadratCounts(
  points: readonly Point2[],
  cells: number,
  width: number,
  height: number,
): number[] {
  const counts = new Array<number>(cells * cells).fill(0);
  for (const { x, y } of points) {
    const column = Math.min(cells - 1, Math.floor((x / width) * cells));
    const row = Math.min(cells - 1, Math.floor((y / height) * cells));
    const index = row * cells + column;
    counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts;
}

/** Mean, variance and the index of dispersion variance / mean of a list of counts. */
export function dispersion(counts: readonly number[]): {
  mean: number;
  variance: number;
  index: number;
} {
  const n = counts.length;
  if (n < 2) return { mean: counts[0] ?? 0, variance: 0, index: 0 };
  const mean = counts.reduce((total, value) => total + value, 0) / n;
  const variance = counts.reduce((total, value) => total + (value - mean) ** 2, 0) / (n - 1);
  return { mean, variance, index: mean > 0 ? variance / mean : 0 };
}

/**
 * Nonhomogeneous spatial Poisson process by thinning: a homogeneous process
 * with rate maxRate, each point kept with probability intensity(x, y) / maxRate.
 */
export function thinnedPattern(
  intensity: (x: number, y: number) => number,
  maxRate: number,
  width: number,
  height: number,
  random: Random,
): { point: Point2; accepted: boolean }[] {
  return poissonPattern(maxRate, width, height, random).map((point) => ({
    point,
    accepted: random.uniform(0, maxRate) < intensity(point.x, point.y),
  }));
}
