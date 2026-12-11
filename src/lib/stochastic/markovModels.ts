import { logChoose } from '../distributions/special.ts';
import type { Matrix } from '../linalg/index.ts';
import type { Random } from '../random/index.ts';
import { absorptionAnalysis } from './markovStructure.ts';

/* PageRank ---------------------------------------------------------------- */

/**
 * Google matrix G = d S + (1 - d) / n, where S follows a uniformly chosen
 * outgoing link and pages without links jump to any page uniformly.
 */
export function googleMatrix(links: readonly (readonly number[])[], damping: number): Matrix {
  const size = links.length;
  return links.map((targets) => {
    const unique = [...new Set(targets)].filter((j) => j >= 0 && j < size);
    return Array.from({ length: size }, (_, j) => {
      const follow = unique.length > 0 ? (unique.includes(j) ? 1 / unique.length : 0) : 1 / size;
      return damping * follow + (1 - damping) / size;
    });
  });
}

/**
 * Power iteration r_{k+1} = r_k G from the uniform vector. Returns every
 * iterate, so the convergence can be shown step by step.
 */
export function pagerankIterates(
  links: readonly (readonly number[])[],
  damping: number,
  iterations: number,
): number[][] {
  const g = googleMatrix(links, damping);
  const size = links.length;
  const iterates = [Array.from({ length: size }, () => 1 / size)];
  for (let k = 0; k < iterations; k += 1) {
    const r = iterates[iterates.length - 1] ?? [];
    iterates.push(
      Array.from({ length: size }, (_, j) =>
        r.reduce((total, value, i) => total + value * (g[i]?.[j] ?? 0), 0),
      ),
    );
  }
  return iterates;
}

/** PageRank vector to within the given L1 tolerance. */
export function pagerank(
  links: readonly (readonly number[])[],
  damping: number,
  tolerance = 1e-12,
  maxIterations = 10_000,
): { rank: number[]; iterations: number } {
  const g = googleMatrix(links, damping);
  const size = links.length;
  let r = Array.from({ length: size }, () => 1 / size);
  for (let k = 1; k <= maxIterations; k += 1) {
    const next = Array.from({ length: size }, (_, j) =>
      r.reduce((total, value, i) => total + value * (g[i]?.[j] ?? 0), 0),
    );
    const change = next.reduce((total, value, i) => total + Math.abs(value - (r[i] ?? 0)), 0);
    r = next;
    if (change < tolerance) return { rank: r, iterations: k };
  }
  return { rank: r, iterations: maxIterations };
}

/** One move of the random surfer: follow a link with probability d, otherwise jump anywhere. */
export function surferStep(
  links: readonly (readonly number[])[],
  page: number,
  damping: number,
  random: Random,
): { page: number; jumped: boolean } {
  const targets = links[page] ?? [];
  if (targets.length === 0 || !random.bernoulli(damping)) {
    return { page: random.int(0, links.length - 1), jumped: true };
  }
  return { page: targets[random.int(0, targets.length - 1)] ?? page, jumped: false };
}

/* Ehrenfest urns ---------------------------------------------------------- */

/**
 * Ehrenfest chain on the number of balls in urn A: a ball chosen uniformly
 * among N changes urn, so i goes to i - 1 with probability i / N and to
 * i + 1 with probability (N - i) / N.
 */
export function ehrenfestMatrix(balls: number): Matrix {
  return Array.from({ length: balls + 1 }, (_, i) =>
    Array.from({ length: balls + 1 }, (_, j) => {
      if (j === i - 1) return i / balls;
      if (j === i + 1) return (balls - i) / balls;
      return 0;
    }),
  );
}

/** Stationary law Binomial(N, 1/2). */
export function ehrenfestStationary(balls: number): number[] {
  return Array.from({ length: balls + 1 }, (_, k) =>
    Math.exp(logChoose(balls, k) - balls * Math.LN2),
  );
}

/** Kac's lemma: the mean return time to k is 1 / pi_k = 2^N / C(N, k). */
export function ehrenfestReturnTime(balls: number, k: number): number {
  return Math.exp(balls * Math.LN2 - logChoose(balls, k));
}

/** Expected number of balls in urn A after n steps from i: N/2 + (i - N/2)(1 - 2/N)^n. */
export function ehrenfestMean(balls: number, start: number, steps: number): number {
  return balls / 2 + (start - balls / 2) * (1 - 2 / balls) ** steps;
}

/* Wright-Fisher ----------------------------------------------------------- */

/**
 * Wright-Fisher transition matrix for N gene copies: the next generation
 * draws N copies with replacement, so j ~ Binomial(N, i / N).
 */
export function wrightFisherMatrix(copies: number): Matrix {
  return Array.from({ length: copies + 1 }, (_, i) => {
    const p = i / copies;
    return Array.from({ length: copies + 1 }, (_, j) => {
      if (p === 0) return j === 0 ? 1 : 0;
      if (p === 1) return j === copies ? 1 : 0;
      // Logarithms keep large coefficients and tiny powers from overflowing.
      return Math.exp(logChoose(copies, j) + j * Math.log(p) + (copies - j) * Math.log(1 - p));
    });
  });
}

export function wrightFisherStep(count: number, copies: number, random: Random): number {
  return random.binomial(copies, count / copies);
}

/** Exact expected number of generations until fixation or loss, from every count 0..N. */
export function wrightFisherFixationTimes(copies: number): number[] {
  const analysis = absorptionAnalysis(wrightFisherMatrix(copies));
  const times = new Array<number>(copies + 1).fill(0);
  analysis?.transient.forEach((state, index) => {
    times[state] = analysis.t[index] ?? 0;
  });
  return times;
}

/** Kimura's diffusion approximation -2N [p log p + (1 - p) log(1 - p)]. */
export function wrightFisherDiffusionTime(copies: number, frequency: number): number {
  const p = frequency;
  if (p <= 0 || p >= 1) return 0;
  return -2 * copies * (p * Math.log(p) + (1 - p) * Math.log(1 - p));
}

/** Expected heterozygosity 2p(1 - p) after n generations: H_0 (1 - 1/N)^n. */
export function wrightFisherHeterozygosity(
  copies: number,
  frequency: number,
  steps: number,
): number {
  return 2 * frequency * (1 - frequency) * (1 - 1 / copies) ** steps;
}

/* Reflected random walk on the natural numbers ---------------------------- */

/**
 * Walk on 0, 1, 2, ... that moves up with probability p and down with
 * probability 1 - p, staying at 0 instead of going below it.
 */
export function reflectedWalkStep(position: number, up: number, random: Random): number {
  if (random.bernoulli(up)) return position + 1;
  return Math.max(0, position - 1);
}

/**
 * Mean return time to 0. For p < 1/2 the walk is positive recurrent with
 * geometric stationary law pi_k = (1 - r) r^k, r = p / (1 - p), and Kac's
 * lemma gives 1 / pi_0 = (1 - p) / (1 - 2p). For p >= 1/2 it is infinite:
 * null recurrent at p = 1/2 and transient above.
 */
export function reflectedWalkReturnTime(up: number): number {
  return up < 0.5 ? (1 - up) / (1 - 2 * up) : Infinity;
}

/** Probability of ever returning to 0 after leaving it. */
export function reflectedWalkReturnProbability(up: number): number {
  // From 0 the walk stays with probability 1 - p (an immediate return) or
  // moves to 1, from where it hits 0 with probability min(1, (1 - p) / p).
  const fromOne = up <= 0.5 ? 1 : (1 - up) / up;
  return 1 - up + up * fromOne;
}

export function reflectedWalkStationary(up: number, states: number): number[] {
  const r = up / (1 - up);
  return Array.from({ length: states }, (_, k) => (1 - r) * r ** k);
}

/* Higher order chains ----------------------------------------------------- */

export interface ExpandedChain {
  /** Pair states (previous, current). */
  pairs: [number, number][];
  /** First-order transition matrix on the pairs. */
  transition: Matrix;
}

/**
 * A second-order chain with P(X_{n+1} = k | X_{n-1} = i, X_n = j) =
 * kernel[i][j][k] becomes a first-order chain on the pairs (X_{n-1}, X_n):
 * (i, j) can only move to (j, k), with probability kernel[i][j][k].
 */
export function expandSecondOrder(
  kernel: readonly (readonly (readonly number[])[])[],
): ExpandedChain {
  const size = kernel.length;
  const pairs: [number, number][] = [];
  for (let i = 0; i < size; i += 1) for (let j = 0; j < size; j += 1) pairs.push([i, j]);
  const transition = pairs.map(([i, j]) =>
    pairs.map(([a, k]) => (a === j ? (kernel[i]?.[j]?.[k] ?? 0) : 0)),
  );
  return { pairs, transition };
}
