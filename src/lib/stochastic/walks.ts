import { logChoose } from '../distributions/special.ts';
import type { Random } from '../random/index.ts';

/**
 * Simple random walks on the integers and on lattices: exact distributions
 * (position, return to the origin, first passage, maximum, arcsine law) and
 * simulation helpers. Every exact formula is written for a walk that starts
 * at 0 and moves +1 with probability p and -1 with probability 1 - p.
 */

/** Positions S_0 = 0, S_1, ..., S_n of a simple random walk. */
export function simulateWalk(steps: number, p: number, random: Random): Int32Array {
  const path = new Int32Array(steps + 1);
  for (let i = 1; i <= steps; i += 1) {
    path[i] = (path[i - 1] ?? 0) + (random.bernoulli(p) ? 1 : -1);
  }
  return path;
}

/** Walk built from a fixed sequence of steps, one per coin flip. */
export function walkFromSteps(steps: readonly number[]): Int32Array {
  const path = new Int32Array(steps.length + 1);
  steps.forEach((step, i) => {
    path[i + 1] = (path[i] ?? 0) + step;
  });
  return path;
}

/** P(S_n = k); zero unless |k| <= n and n + k is even. */
export function walkProbability(n: number, k: number, p = 0.5): number {
  if (Math.abs(k) > n || (n + k) % 2 !== 0) return 0;
  const ups = (n + k) / 2;
  const q = 1 - p;
  if (p === 0) return ups === 0 ? 1 : 0;
  if (q === 0) return ups === n ? 1 : 0;
  return Math.exp(logChoose(n, ups) + ups * Math.log(p) + (n - ups) * Math.log(q));
}

/** Support -n, -n + 2, ..., n of S_n with its probabilities. */
export function walkPmf(n: number, p = 0.5): { k: number; probability: number }[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = -n + 2 * i;
    return { k, probability: walkProbability(n, k, p) };
  });
}

/** E[S_n] = n (2p - 1). */
export function walkMean(n: number, p = 0.5): number {
  return n * (2 * p - 1);
}

/** Var(S_n) = 4 n p (1 - p). */
export function walkVariance(n: number, p = 0.5): number {
  return 4 * n * p * (1 - p);
}

/** P(S_n >= a), or P(S_n > a) when `strict`. */
export function walkTail(n: number, a: number, p = 0.5, strict = false): number {
  let total = 0;
  for (let k = -n; k <= n; k += 2) {
    if (strict ? k > a : k >= a) total += walkProbability(n, k, p);
  }
  return Math.min(1, total);
}

/**
 * Reflection principle for the symmetric walk and a level a > 0:
 * P(max_{m <= n} S_m >= a) = 2 P(S_n > a) + P(S_n = a).
 */
export function maxAtLeastProbability(n: number, a: number): number {
  if (a <= 0) return 1;
  return 2 * walkTail(n, a, 0.5, true) + walkProbability(n, a, 0.5);
}

/** Index of the first visit to level a, or -1 if the path never reaches it. */
export function firstHittingIndex(path: ArrayLike<number>, a: number): number {
  for (let i = 0; i < path.length; i += 1) {
    if (path[i] === a) return i;
  }
  return -1;
}

/** Path reflected across level a after its first visit to a; unchanged if it never gets there. */
export function reflectAfterHitting(path: ArrayLike<number>, a: number): Int32Array {
  const result = Int32Array.from(path as ArrayLike<number>);
  const hit = firstHittingIndex(path, a);
  if (hit < 0) return result;
  for (let i = hit + 1; i < result.length; i += 1) result[i] = 2 * a - (result[i] ?? 0);
  return result;
}

export function pathMaximum(path: ArrayLike<number>): number {
  let best = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < path.length; i += 1) best = Math.max(best, path[i] ?? 0);
  return best;
}

/**
 * Probability that the symmetric walk is at 0 at time 2m: C(2m, m) / 4^m.
 * Computed in logarithms so it stays accurate for large m.
 */
export function returnProbability1D(m: number): number {
  if (m === 0) return 1;
  return Math.exp(logChoose(2 * m, m) - 2 * m * Math.log(2));
}

/** Probability that the first return to 0 happens at time 2m: u_{2m} / (2m - 1). */
export function firstReturnProbability1D(m: number): number {
  if (m <= 0) return 0;
  return returnProbability1D(m) / (2 * m - 1);
}

function logSumExp(values: readonly number[]): number {
  const top = Math.max(...values);
  if (!Number.isFinite(top)) return top;
  let total = 0;
  for (const value of values) total += Math.exp(value - top);
  return top + Math.log(total);
}

/**
 * u_n = P(S_n = 0) for the simple symmetric walk on Z^d, d = 1, 2 or 3, for
 * n = 0..maxSteps. Two dimensions use the rotation trick (the walk is a pair
 * of independent one-dimensional walks), so u_{2m} = (C(2m,m)/4^m)^2. Three
 * dimensions use the closed-walk count C(2m,m) sum_k C(m,k)^2 C(2k,k)
 * divided by 6^{2m}.
 */
export function latticeReturnProbabilities(dimension: 1 | 2 | 3, maxSteps: number): Float64Array {
  const u = new Float64Array(maxSteps + 1);
  u[0] = 1;
  for (let n = 2; n <= maxSteps; n += 2) {
    const m = n / 2;
    if (dimension === 1) u[n] = returnProbability1D(m);
    else if (dimension === 2) u[n] = returnProbability1D(m) ** 2;
    else {
      const terms = Array.from(
        { length: m + 1 },
        (_, k) => 2 * logChoose(m, k) + logChoose(2 * k, k),
      );
      u[n] = Math.exp(logChoose(2 * m, m) + logSumExp(terms) - 2 * m * Math.log(6));
    }
  }
  return u;
}

/**
 * Probability that the walk has returned to the origin at least once by time
 * n, for n = 0..maxSteps. First-return probabilities f_n come from the
 * renewal equation u_n = sum_{k=1}^{n} f_k u_{n-k}; the result is their
 * cumulative sum.
 */
export function returnByTime(dimension: 1 | 2 | 3, maxSteps: number): Float64Array {
  const u = latticeReturnProbabilities(dimension, maxSteps);
  const f = new Float64Array(maxSteps + 1);
  const cumulative = new Float64Array(maxSteps + 1);
  for (let n = 1; n <= maxSteps; n += 1) {
    if (n % 2 === 1) {
      cumulative[n] = cumulative[n - 1] ?? 0;
      continue;
    }
    let value = u[n] ?? 0;
    for (let k = 2; k < n; k += 2) value -= (f[k] ?? 0) * (u[n - k] ?? 0);
    f[n] = value;
    cumulative[n] = (cumulative[n - 1] ?? 0) + value;
  }
  return cumulative;
}

/**
 * Pólya's return probabilities: the simple walk returns to its starting
 * point with probability 1 in one and two dimensions and with probability
 * 1 - 1/u(3) = 0.3405... in three, where u(3) = 1.5163... is the expected
 * number of visits to the origin (Watson's integral).
 */
export const POLYA_RETURN_PROBABILITY: Record<1 | 2 | 3, number> = {
  1: 1,
  2: 1,
  3: 0.3405373296,
};

/**
 * Hitting time theorem: for a level a != 0, P(T_a = n) = (|a| / n) P(S_n = a),
 * valid for any p.
 */
export function firstPassageProbability(a: number, n: number, p = 0.5): number {
  if (a === 0) return n === 0 ? 1 : 0;
  if (n < Math.abs(a)) return 0;
  return (Math.abs(a) / n) * walkProbability(n, a, p);
}

/** P(T_a <= n). */
export function firstPassageCdf(a: number, n: number, p = 0.5): number {
  let total = 0;
  for (let m = Math.abs(a); m <= n; m += 1) total += firstPassageProbability(a, m, p);
  return Math.min(1, total);
}

/**
 * Probability that the walk ever reaches level a > 0: 1 when p >= 1/2 and
 * (p / q)^a otherwise.
 */
export function eventualHitProbability(a: number, p = 0.5): number {
  if (a <= 0) return 1;
  if (p >= 0.5) return 1;
  return (p / (1 - p)) ** a;
}

/** Number of steps i in 1..n whose edge from S_{i-1} to S_i lies above 0. */
export function timePositive(path: ArrayLike<number>): number {
  let count = 0;
  for (let i = 1; i < path.length; i += 1) {
    if ((path[i - 1] ?? 0) + (path[i] ?? 0) > 0) count += 1;
  }
  return count;
}

/** Index of the last visit to 0. */
export function lastZero(path: ArrayLike<number>): number {
  for (let i = path.length - 1; i >= 0; i -= 1) {
    if (path[i] === 0) return i;
  }
  return 0;
}

/**
 * Discrete arcsine law for a walk of 2n steps: both the time spent above
 * zero and the time of the last zero equal 2k with probability
 * u_{2k} u_{2n-2k}. Returns the probabilities for k = 0..n.
 */
export function discreteArcsinePmf(n: number): number[] {
  return Array.from(
    { length: n + 1 },
    (_, k) => returnProbability1D(k) * returnProbability1D(n - k),
  );
}

/** Arcsine density 1 / (pi sqrt(x (1 - x))) on (0, 1). */
export function arcsineDensity(x: number): number {
  if (x <= 0 || x >= 1) return Number.POSITIVE_INFINITY;
  return 1 / (Math.PI * Math.sqrt(x * (1 - x)));
}

/** Arcsine distribution function (2 / pi) arcsin(sqrt(x)). */
export function arcsineCdf(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return (2 / Math.PI) * Math.asin(Math.sqrt(x));
}

/**
 * One step of the gambler's walk with absorbing barriers at 0 and `target`:
 * the distribution over capitals 0..target one bet later.
 */
export function absorbingStep(distribution: readonly number[], p: number): number[] {
  const target = distribution.length - 1;
  const next = new Array<number>(target + 1).fill(0);
  next[0] = distribution[0] ?? 0;
  next[target] = distribution[target] ?? 0;
  for (let k = 1; k < target; k += 1) {
    const mass = distribution[k] ?? 0;
    next[k + 1] = (next[k + 1] ?? 0) + p * mass;
    next[k - 1] = (next[k - 1] ?? 0) + (1 - p) * mass;
  }
  return next;
}

/** Distribution of the capital after `steps` bets, starting from `start`. */
export function absorbingDistribution(
  start: number,
  target: number,
  p: number,
  steps: number,
): number[] {
  let distribution: number[] = Array.from({ length: target + 1 }, (_, k) => (k === start ? 1 : 0));
  for (let i = 0; i < steps; i += 1) distribution = absorbingStep(distribution, p);
  return distribution;
}

/** P(duration = n) for n = 0..maxSteps: the mass absorbed exactly at bet n. */
export function ruinDurationPmf(
  start: number,
  target: number,
  p: number,
  maxSteps: number,
): number[] {
  const result = [0];
  let distribution: number[] = Array.from({ length: target + 1 }, (_, k) => (k === start ? 1 : 0));
  let absorbed = (distribution[0] ?? 0) + (distribution[target] ?? 0);
  for (let n = 1; n <= maxSteps; n += 1) {
    distribution = absorbingStep(distribution, p);
    const now = (distribution[0] ?? 0) + (distribution[target] ?? 0);
    result.push(now - absorbed);
    absorbed = now;
  }
  return result;
}

/** Ruin probability q_k = 1 - P(reach target before 0) from capital k. */
export function ruinProbability(start: number, target: number, p: number): number {
  if (start <= 0) return 1;
  if (start >= target) return 0;
  const q = 1 - p;
  if (Math.abs(p - q) < 1e-12) return 1 - start / target;
  const r = q / p;
  return (r ** start - r ** target) / (1 - r ** target);
}

/**
 * Expected number of bets until the gambler is ruined or reaches the target:
 * k (N - k) in the fair game and k / (q - p) - (N / (q - p)) (1 - r^k) / (1 - r^N)
 * with r = q / p otherwise.
 */
export function expectedRuinDuration(start: number, target: number, p: number): number {
  if (start <= 0 || start >= target) return 0;
  const q = 1 - p;
  if (Math.abs(p - q) < 1e-12) return start * (target - start);
  const r = q / p;
  return start / (q - p) - (target / (q - p)) * ((1 - r ** start) / (1 - r ** target));
}

/** One step of the simple walk on Z^d: the axis that moves and its sign. */
export function latticeStep(dimension: number, random: Random): { axis: number; sign: 1 | -1 } {
  return { axis: random.int(0, dimension - 1), sign: random.bernoulli(0.5) ? 1 : -1 };
}

/** Graph given by its adjacency lists. */
export type AdjacencyList = readonly (readonly number[])[];

export function graphDegrees(adjacency: AdjacencyList): number[] {
  return adjacency.map((neighbors) => neighbors.length);
}

/**
 * Stationary distribution of the simple random walk on a connected
 * undirected graph: pi(v) = deg(v) / (2 |E|).
 */
export function graphStationary(adjacency: AdjacencyList): number[] {
  const degrees = graphDegrees(adjacency);
  const total = degrees.reduce((sum, value) => sum + value, 0);
  return degrees.map((degree) => (total > 0 ? degree / total : 0));
}

/** Next vertex of a simple random walk: a uniformly chosen neighbor. */
export function graphWalkStep(adjacency: AdjacencyList, vertex: number, random: Random): number {
  const neighbors = adjacency[vertex] ?? [];
  if (neighbors.length === 0) return vertex;
  return neighbors[random.int(0, neighbors.length - 1)] ?? vertex;
}

/** Transition matrix of the simple random walk on a graph, P(v, w) = 1 / deg(v) for each edge. */
export function graphTransitionMatrix(adjacency: AdjacencyList): number[][] {
  const size = adjacency.length;
  return adjacency.map((neighbors) => {
    const row = new Array<number>(size).fill(0);
    for (const w of neighbors) row[w] = (row[w] ?? 0) + 1 / neighbors.length;
    return row;
  });
}

/** Adjacency lists of an undirected graph from its edge list. */
export function adjacencyFromEdges(size: number, edges: readonly (readonly [number, number])[]) {
  const adjacency: number[][] = Array.from({ length: size }, () => []);
  for (const [a, b] of edges) {
    adjacency[a]?.push(b);
    adjacency[b]?.push(a);
  }
  return adjacency;
}
