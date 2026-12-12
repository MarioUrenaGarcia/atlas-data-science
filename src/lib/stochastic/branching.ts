import type { Random } from '../random/index.ts';

export const OFFSPRING_IDS = ['poisson', 'binomial', 'geometrica', 'cero-o-dos'] as const;
export type OffspringId = (typeof OFFSPRING_IDS)[number];

export interface OffspringLaw {
  id: OffspringId;
  /** Mean number of children m. */
  mean: number;
  variance: number;
  /** Probability generating function G(s) = E[s^X]. */
  pgf: (s: number) => number;
  /** Probability of exactly k children. */
  pmf: (k: number) => number;
  sample: (random: Random) => number;
}

/** Number of trials of the binomial offspring law. */
export const BINOMIAL_TRIALS = 3;

function factorial(k: number): number {
  let result = 1;
  for (let i = 2; i <= k; i += 1) result *= i;
  return result;
}

/**
 * Offspring distributions with mean m:
 * - poisson: Poisson(m).
 * - binomial: Binomial(3, m / 3), at most three children.
 * - geometrica: P(k) = (1 - p) p^k on k = 0, 1, ... with p = m / (1 + m).
 * - cero-o-dos: two children with probability m / 2, none otherwise (binary fission).
 */
export function offspringLaw(id: OffspringId, mean: number): OffspringLaw {
  switch (id) {
    case 'poisson':
      return {
        id,
        mean,
        variance: mean,
        pgf: (s) => Math.exp(mean * (s - 1)),
        pmf: (k) => (k < 0 ? 0 : (Math.exp(-mean) * mean ** k) / factorial(k)),
        sample: (random) => random.poisson(mean),
      };
    case 'binomial': {
      const n = BINOMIAL_TRIALS;
      const p = Math.min(1, mean / n);
      return {
        id,
        mean: n * p,
        variance: n * p * (1 - p),
        pgf: (s) => (1 - p + p * s) ** n,
        pmf: (k) =>
          k < 0 || k > n
            ? 0
            : (factorial(n) / (factorial(k) * factorial(n - k))) * p ** k * (1 - p) ** (n - k),
        sample: (random) => random.binomial(n, p),
      };
    }
    case 'geometrica': {
      const p = mean / (1 + mean);
      return {
        id,
        mean,
        variance: mean * (1 + mean),
        pgf: (s) => (1 - p) / (1 - p * s),
        pmf: (k) => (k < 0 ? 0 : (1 - p) * p ** k),
        sample: (random) => random.geometric(1 - p) - 1,
      };
    }
    case 'cero-o-dos': {
      const p = Math.min(1, mean / 2);
      return {
        id,
        mean: 2 * p,
        variance: 4 * p * (1 - p),
        pgf: (s) => 1 - p + p * s * s,
        pmf: (k) => (k === 0 ? 1 - p : k === 2 ? p : 0),
        sample: (random) => (random.bernoulli(p) ? 2 : 0),
      };
    }
  }
}

/**
 * Iterates s_{n+1} = G(s_n) from s_0 = 0. The value s_n is P(Z_n = 0), the
 * probability of extinction by generation n, and the sequence increases to
 * the smallest fixed point of G in [0, 1].
 */
export function extinctionIterates(pgf: (s: number) => number, generations: number): number[] {
  const values = [0];
  for (let n = 0; n < generations; n += 1) values.push(pgf(values[n] ?? 0));
  return values;
}

/** Extinction probability q, the smallest root of G(s) = s in [0, 1]. */
export function extinctionProbability(pgf: (s: number) => number, tolerance = 1e-12): number {
  let s = 0;
  for (let i = 0; i < 100_000; i += 1) {
    const next = pgf(s);
    if (Math.abs(next - s) < tolerance) return next;
    s = next;
  }
  return s;
}

/**
 * Sizes Z_0 = 1, Z_1, ... of a Galton-Watson process until extinction or
 * `generations`. When a generation exceeds `cap` it is not expanded further
 * and the sizes stop there (the process has clearly escaped).
 */
export function galtonWatsonSizes(
  law: OffspringLaw,
  generations: number,
  random: Random,
  cap = 100_000,
): number[] {
  const sizes = [1];
  for (let n = 0; n < generations; n += 1) {
    const current = sizes[n] ?? 0;
    if (current === 0 || current > cap) break;
    let next = 0;
    for (let i = 0; i < current; i += 1) next += law.sample(random);
    sizes.push(next);
  }
  return sizes;
}

export interface FamilyTree {
  /** For each generation, the parent index (in the previous generation) of every individual. */
  parents: number[][];
  /** Size of each generation; may exceed the stored individuals when truncated. */
  sizes: number[];
}

/**
 * Explicit family tree for drawing: individuals of generation n + 1 are
 * listed in the order of their parents. Generations larger than `maxStored`
 * keep only their size.
 */
export function galtonWatsonTree(
  law: OffspringLaw,
  generations: number,
  random: Random,
  maxStored = 400,
): FamilyTree {
  const parents: number[][] = [[-1]];
  const sizes = [1];
  for (let n = 0; n < generations; n += 1) {
    const size = sizes[n] ?? 0;
    if (size === 0) break;
    const stored = parents[n]?.length ?? 0;
    const nextParents: number[] = [];
    let total = 0;
    for (let i = 0; i < size; i += 1) {
      const children = law.sample(random);
      total += children;
      if (i < stored && size <= maxStored)
        for (let c = 0; c < children; c += 1) nextParents.push(i);
    }
    sizes.push(total);
    parents.push(total <= maxStored && size <= maxStored ? nextParents : []);
    if (total > 1_000_000) break;
  }
  return { parents, sizes };
}

/** Expected generation size E[Z_n] = m^n and variance for Z_0 = 1. */
export function generationMoments(
  mean: number,
  variance: number,
  n: number,
): { mean: number; variance: number } {
  const expected = mean ** n;
  if (Math.abs(mean - 1) < 1e-12) return { mean: expected, variance: n * variance };
  return {
    mean: expected,
    variance: (variance * mean ** (n - 1) * (mean ** n - 1)) / (mean - 1),
  };
}
