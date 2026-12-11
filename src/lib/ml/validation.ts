import { normal } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';

/** Fisher-Yates shuffle of 0 ... n - 1 with the given generator. */
export function shuffledIndices(n: number, random: Random): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = random.int(0, i);
    const tmp = order[i] ?? 0;
    order[i] = order[j] ?? 0;
    order[j] = tmp;
  }
  return order;
}

/** Hold-out split: a random fraction of the indices for testing and the rest for training. */
export function holdout(n: number, testFraction: number, random: Random): { train: number[]; test: number[] } {
  const order = shuffledIndices(n, random);
  const cut = Math.round(n * testFraction);
  return { test: order.slice(0, cut).sort((a, b) => a - b), train: order.slice(cut).sort((a, b) => a - b) };
}

/** Fold number of each index for k-fold cross validation, folds as equal in size as possible. */
export function kFoldAssignment(n: number, k: number, random: Random): number[] {
  const fold = new Array<number>(n).fill(0);
  shuffledIndices(n, random).forEach((index, position) => {
    fold[index] = position % k;
  });
  return fold;
}

/** Stratified k-fold: each class is dealt to the folds separately so every fold keeps the class proportions. */
export function stratifiedAssignment(labels: readonly number[], k: number, random: Random): number[] {
  const fold = new Array<number>(labels.length).fill(0);
  const classes = [...new Set(labels)];
  let offset = 0;
  for (const c of classes) {
    const members = labels.flatMap((l, i) => (l === c ? [i] : []));
    const order = shuffledIndices(members.length, random);
    order.forEach((position, rank) => {
      const index = members[position] ?? 0;
      fold[index] = (rank + offset) % k;
    });
    offset += members.length;
  }
  return fold;
}

/** Group k-fold: whole groups go to a fold, so no group appears in both training and validation. */
export function groupAssignment(groups: readonly number[], k: number, random: Random): number[] {
  const distinct = [...new Set(groups)];
  const order = shuffledIndices(distinct.length, random);
  const groupFold = new Map<number, number>();
  order.forEach((position, rank) => groupFold.set(distinct[position] ?? 0, rank % k));
  return groups.map((g) => groupFold.get(g) ?? 0);
}

/** McNemar test on the two discordant counts, with continuity correction. */
export function mcnemar(onlyAWrong: number, onlyBWrong: number): { statistic: number; pValue: number } {
  const total = onlyAWrong + onlyBWrong;
  if (total === 0) return { statistic: 0, pValue: 1 };
  const statistic = (Math.abs(onlyAWrong - onlyBWrong) - 1) ** 2 / total;
  // A chi-square with one degree of freedom is the square of a standard normal.
  const pValue = 2 * (1 - normal(0, 1).cdf(Math.sqrt(Math.max(0, statistic))));
  return { statistic, pValue };
}

/** Paired t statistic on per fold differences, with its degrees of freedom. */
export function pairedT(differences: readonly number[]): { t: number; df: number; mean: number; sd: number } {
  const n = differences.length;
  const mean = differences.reduce((s, d) => s + d, 0) / Math.max(1, n);
  const sd = n < 2 ? 0 : Math.sqrt(differences.reduce((s, d) => s + (d - mean) ** 2, 0) / (n - 1));
  return { t: sd === 0 ? 0 : mean / (sd / Math.sqrt(n)), df: n - 1, mean, sd };
}

export interface GaussianProcessFit {
  mean: (x: number) => number;
  sd: (x: number) => number;
}

/**
 * Gaussian process regression in one dimension with a squared exponential
 * kernel, used as the surrogate of Bayesian optimization. The kernel
 * matrix is small, so a plain Cholesky factorization is enough.
 */
export function gaussianProcess1d(
  xs: readonly number[],
  ys: readonly number[],
  lengthScale: number,
  signal = 1,
  noise = 1e-6,
): GaussianProcessFit {
  const n = xs.length;
  const kernel = (a: number, b: number) => signal * signal * Math.exp(-((a - b) ** 2) / (2 * lengthScale * lengthScale));
  const mu = n === 0 ? 0 : ys.reduce((s, y) => s + y, 0) / n;
  const K = xs.map((a, i) => xs.map((b, j) => kernel(a, b) + (i === j ? noise : 0)));
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = K[i]?.[j] ?? 0;
      for (let k = 0; k < j; k += 1) sum -= (L[i]?.[k] ?? 0) * (L[j]?.[k] ?? 0);
      (L[i] as number[])[j] = i === j ? Math.sqrt(Math.max(sum, 1e-12)) : sum / (L[j]?.[j] ?? 1);
    }
  }
  const forward = (b: readonly number[]) => {
    const z = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i += 1) {
      let s = b[i] ?? 0;
      for (let k = 0; k < i; k += 1) s -= (L[i]?.[k] ?? 0) * (z[k] ?? 0);
      z[i] = s / (L[i]?.[i] ?? 1);
    }
    return z;
  };
  const backward = (z: readonly number[]) => {
    const x = new Array<number>(n).fill(0);
    for (let i = n - 1; i >= 0; i -= 1) {
      let s = z[i] ?? 0;
      for (let k = i + 1; k < n; k += 1) s -= (L[k]?.[i] ?? 0) * (x[k] ?? 0);
      x[i] = s / (L[i]?.[i] ?? 1);
    }
    return x;
  };
  const alpha = backward(forward(ys.map((y) => y - mu)));
  return {
    mean: (x) => mu + xs.reduce((s, a, i) => s + kernel(x, a) * (alpha[i] ?? 0), 0),
    sd: (x) => {
      const v = forward(xs.map((a) => kernel(x, a)));
      const variance = signal * signal - v.reduce((s, t) => s + t * t, 0);
      return Math.sqrt(Math.max(0, variance));
    },
  };
}

/** Expected improvement over the best value found so far, for minimization. */
export function expectedImprovement(mean: number, sd: number, best: number): number {
  if (sd <= 1e-12) return Math.max(0, best - mean);
  const z = (best - mean) / sd;
  const n = normal(0, 1);
  return (best - mean) * n.cdf(z) + sd * n.pdf(z);
}

export interface HalvingRound {
  budget: number;
  survivors: number[];
  scores: number[];
}

/**
 * Successive halving: every configuration gets a small budget, the best
 * fraction 1/eta survives and gets eta times more, until one remains.
 * `evaluate(config, budget)` returns a loss to minimize.
 */
export function successiveHalving(
  configs: number,
  minBudget: number,
  eta: number,
  evaluate: (config: number, budget: number) => number,
): HalvingRound[] {
  const rounds: HalvingRound[] = [];
  let survivors = Array.from({ length: configs }, (_, i) => i);
  let budget = minBudget;
  while (survivors.length > 0) {
    const scores = survivors.map((c) => evaluate(c, budget));
    rounds.push({ budget, survivors, scores });
    if (survivors.length === 1) break;
    const keep = Math.max(1, Math.floor(survivors.length / eta));
    survivors = survivors
      .map((c, i) => ({ c, s: scores[i] ?? Infinity }))
      .sort((a, b) => a.s - b.s)
      .slice(0, keep)
      .map((item) => item.c);
    budget *= eta;
  }
  return rounds;
}
