import { binomial } from '../distributions/index.ts';
import type { Random } from '../random/index.ts';

/** Fair games whose fortune is a martingale. */
export const FAIR_GAME_IDS = ['volado', 'dado', 'multiplicativo'] as const;
export type FairGameId = (typeof FAIR_GAME_IDS)[number];

/** Payoff factors of the multiplicative game: the fortune is multiplied by one of them. */
export const MULTIPLICATIVE_UP = 1.5;
export const MULTIPLICATIVE_DOWN = 0.5;

/** One round of a fair game starting from `value`. */
export function fairGameStep(game: FairGameId, value: number, random: Random): number {
  switch (game) {
    case 'volado':
      return value + (random.bernoulli(0.5) ? 1 : -1);
    case 'dado':
      // A die roll minus its mean 3.5 is a centered increment in {-2.5, ..., 2.5}.
      return value + random.int(1, 6) - 3.5;
    case 'multiplicativo':
      return value * (random.bernoulli(0.5) ? MULTIPLICATIVE_UP : MULTIPLICATIVE_DOWN);
  }
}

/** Plus or minus one with up-probability p: a sub- or supermartingale unless p = 1/2. */
export function biasedStep(value: number, p: number, random: Random): number {
  return value + (random.bernoulli(p) ? 1 : -1);
}

/**
 * Simulates `count` paths of length steps + 1 (times 0..steps) from `start`
 * with the given one-step transition.
 */
export function simulatePaths(
  count: number,
  steps: number,
  start: number,
  step: (value: number, time: number) => number,
): Float64Array[] {
  return Array.from({ length: count }, () => {
    const path = new Float64Array(steps + 1);
    path[0] = start;
    for (let n = 1; n <= steps; n += 1) path[n] = step(path[n - 1] ?? 0, n);
    return path;
  });
}

/** Mean across paths at every time. */
export function ensembleMean(paths: readonly Float64Array[], length: number): Float64Array {
  const mean = new Float64Array(length);
  if (paths.length === 0) return mean;
  for (const path of paths) {
    for (let n = 0; n < length; n += 1) mean[n] = (mean[n] ?? 0) + (path[n] ?? 0);
  }
  for (let n = 0; n < length; n += 1) mean[n] = (mean[n] ?? 0) / paths.length;
  return mean;
}

/**
 * Doob decomposition of the walk with up-probability p: X_n = X_0 + M_n + A_n
 * with predictable drift A_n = n (2p - 1). Returns the martingale part
 * X_n - A_n of a path.
 */
export function compensator(n: number, p: number): number {
  return n * (2 * p - 1);
}

export function martingalePart(path: Float64Array, p: number): Float64Array {
  return path.map((value, n) => value - compensator(n, p));
}

/** A shuffled deck given as booleans, true for red cards. */
export function shuffledDeck(red: number, total: number, random: Random): boolean[] {
  const deck = Array.from({ length: total }, (_, i) => i < red);
  return random.shuffle(deck);
}

/**
 * Doob martingale of X = 1{last card is red}: after revealing n cards,
 * E[X | F_n] is the share of red cards among the total - n still hidden.
 * The path has times 0..total - 1 and ends exactly at X.
 */
export function deckDoobPath(deck: readonly boolean[]): Float64Array {
  const total = deck.length;
  let redLeft = deck.filter(Boolean).length;
  const path = new Float64Array(total);
  for (let n = 0; n < total; n += 1) {
    path[n] = redLeft / (total - n);
    if (deck[n]) redLeft -= 1;
  }
  return path;
}

/**
 * Doob martingale of X = number of heads in N tosses with head probability
 * p: M_n = H_n + (N - n) p, from E[X] at n = 0 to X at n = N.
 */
export function coinDoobPath(tosses: readonly boolean[], p: number): Float64Array {
  const total = tosses.length;
  const path = new Float64Array(total + 1);
  let heads = 0;
  for (let n = 0; n <= total; n += 1) {
    path[n] = heads + (total - n) * p;
    if (n < total && tosses[n]) heads += 1;
  }
  return path;
}

/** First index at which the path reaches `upper` or falls to `lower`, or null. */
export function firstExit(path: Float64Array, upper: number, lower: number): number | null {
  for (let n = 0; n < path.length; n += 1) {
    const value = path[n] ?? 0;
    if (value >= upper || value <= lower) return n;
  }
  return null;
}

/** Probability that a symmetric simple walk from 0 hits +a before -b. */
export function hitUpperProbability(a: number, b: number): number {
  return b / (a + b);
}

/** Expected exit time of a symmetric simple walk from 0 out of (-b, a). */
export function expectedExitTime(a: number, b: number): number {
  return a * b;
}

/**
 * P(max_{k <= n} S_k >= a) for a symmetric simple walk and an integer a >= 1,
 * by the reflection principle: P(S_n >= a) + P(S_n > a).
 */
export function walkMaximumTail(n: number, a: number): number {
  if (a <= 0) return 1;
  const law = binomial(n, 0.5);
  // S_n = 2U - n with U ~ Binomial(n, 1/2).
  let total = 0;
  for (let u = 0; u <= n; u += 1) {
    const s = 2 * u - n;
    const mass = law.pmf(u);
    if (s >= a) total += mass;
    if (s > a) total += mass;
  }
  return Math.min(1, total);
}

/** walkMaximumTail for levels 1..maxLevel at once, reusing one binomial table. */
export function walkMaximumTailCurve(n: number, maxLevel: number): number[] {
  const law = binomial(n, 0.5);
  // tail[s + n] = P(S_n >= s) for s in -n..n.
  const atLeast = new Array<number>(2 * n + 3).fill(0);
  for (let u = n; u >= 0; u -= 1) {
    const s = 2 * u - n;
    atLeast[s + n] = law.pmf(u);
  }
  for (let index = 2 * n; index >= 0; index -= 1) {
    atLeast[index] = (atLeast[index] ?? 0) + (atLeast[index + 1] ?? 0);
  }
  return Array.from({ length: maxLevel }, (_, k) => {
    const a = k + 1;
    const ge = a <= n ? (atLeast[a + n] ?? 0) : 0;
    const gt = a + 1 <= n ? (atLeast[a + 1 + n] ?? 0) : 0;
    return Math.min(1, ge + gt);
  });
}

/** E[S_n^+] for a symmetric simple walk, by summing over the binomial law. */
export function walkExpectedPositivePart(n: number): number {
  const law = binomial(n, 0.5);
  let total = 0;
  for (let u = 0; u <= n; u += 1) total += Math.max(0, 2 * u - n) * law.pmf(u);
  return total;
}

/** Doob's maximal inequality: P(max_k X_k >= lambda) <= E[X_n^+] / lambda. */
export function doobMaximalBound(expectedPositivePart: number, lambda: number): number {
  return Math.min(1, expectedPositivePart / lambda);
}

/** Doob's L2 inequality: E[max_k |M_k|^2] <= 4 E[M_n^2]. */
export function doobL2Bound(secondMoment: number): number {
  return 4 * secondMoment;
}

/** Running maximum of a path. */
export function runningMaximum(path: Float64Array): Float64Array {
  const result = new Float64Array(path.length);
  let best = -Infinity;
  path.forEach((value, n) => {
    best = Math.max(best, value);
    result[n] = best;
  });
  return result;
}

/**
 * Proportion of red balls in a Polya urn after each draw: a ball is drawn
 * and returned together with `added` balls of its color. The proportion is
 * a martingale; with added = 1 it converges to a Beta(red, blue) limit.
 */
export function polyaUrnPath(
  red: number,
  blue: number,
  draws: number,
  random: Random,
  added = 1,
): Float64Array {
  const path = new Float64Array(draws + 1);
  let r = red;
  let total = red + blue;
  path[0] = r / total;
  for (let n = 1; n <= draws; n += 1) {
    if (random.bernoulli(r / total)) r += added;
    total += added;
    path[n] = r / total;
  }
  return path;
}

/** Parameters of the Beta law of the urn limit when one ball is added per draw. */
export function polyaLimit(red: number, blue: number): { a: number; b: number } {
  return { a: red, b: blue };
}

/** One-sided Azuma-Hoeffding bound P(M_n - M_0 >= t) <= exp(-t^2 / (2 sum c_k^2)). */
export function azumaBound(t: number, sumSquares: number): number {
  if (t <= 0) return 1;
  return Math.min(1, Math.exp((-t * t) / (2 * sumSquares)));
}

/** Two-sided version P(|M_n - M_0| >= t) <= 2 exp(-t^2 / (2 sum c_k^2)). */
export function azumaTwoSided(t: number, sumSquares: number): number {
  return Math.min(1, 2 * azumaBound(t, sumSquares));
}

/** Martingales with bounded differences used to illustrate Azuma-Hoeffding. */
export const BOUNDED_GAME_IDS = ['volado', 'uniforme', 'apuesta-variable'] as const;
export type BoundedGameId = (typeof BOUNDED_GAME_IDS)[number];

/** Bet after a win in the adaptive game; after a loss the full unit is bet. */
export const ADAPTIVE_SMALL_BET = 0.5;

/**
 * Path of a martingale whose differences are bounded by 1. In the adaptive
 * game the stake depends on the previous outcome, so the differences are
 * dependent; Azuma still applies because each stake is known in advance.
 */
export function boundedMartingalePath(
  game: BoundedGameId,
  steps: number,
  random: Random,
): Float64Array {
  const path = new Float64Array(steps + 1);
  let lastWon = false;
  for (let n = 1; n <= steps; n += 1) {
    let difference: number;
    if (game === 'volado') difference = random.bernoulli(0.5) ? 1 : -1;
    else if (game === 'uniforme') difference = random.uniform(-1, 1);
    else {
      const stake = lastWon ? ADAPTIVE_SMALL_BET : 1;
      lastWon = random.bernoulli(0.5);
      difference = lastWon ? stake : -stake;
    }
    path[n] = (path[n - 1] ?? 0) + difference;
  }
  return path;
}

/** Share of values with |value| >= t. */
export function empiricalTwoSidedTail(values: readonly number[], t: number): number {
  if (values.length === 0) return 0;
  let count = 0;
  for (const value of values) if (Math.abs(value) >= t - 1e-12) count += 1;
  return count / values.length;
}

export interface DoublingSettings {
  bankroll: number;
  baseBet: number;
  /** Largest bet the table accepts; Infinity for no limit. */
  tableLimit: number;
  /** Probability of winning each even-money bet. */
  p: number;
  rounds: number;
}

export interface DoublingPath {
  capital: Float64Array;
  /** Total amount bet up to each round. */
  wagered: Float64Array;
  /** Round at which the gambler could no longer bet, or null. */
  ruinedAt: number | null;
  /** Largest bet placed. */
  largestBet: number;
}

/**
 * The doubling strategy: bet the base amount, double after each loss and go
 * back to the base after a win. The bet is capped by the table limit and by
 * the available capital; with nothing left the gambler stops.
 */
export function doublingPath(settings: DoublingSettings, random: Random): DoublingPath {
  const { bankroll, baseBet, tableLimit, p, rounds } = settings;
  const capital = new Float64Array(rounds + 1);
  const wagered = new Float64Array(rounds + 1);
  capital[0] = bankroll;
  let money = bankroll;
  let wanted = baseBet;
  let ruinedAt: number | null = null;
  let largestBet = 0;
  for (let n = 1; n <= rounds; n += 1) {
    if (money <= 0) {
      ruinedAt ??= n - 1;
      capital[n] = 0;
      wagered[n] = wagered[n - 1] ?? 0;
      continue;
    }
    const bet = Math.min(wanted, tableLimit, money);
    largestBet = Math.max(largestBet, bet);
    wagered[n] = (wagered[n - 1] ?? 0) + bet;
    if (random.bernoulli(p)) {
      money += bet;
      wanted = baseBet;
    } else {
      money -= bet;
      wanted *= 2;
    }
    capital[n] = money;
  }
  if (money <= 0) ruinedAt ??= rounds;
  return { capital, wagered, ruinedAt, largestBet };
}

/** Probability of at least one run of `k` consecutive losses within `n` rounds. */
export function losingStreakProbability(n: number, k: number, q: number): number {
  // state[j] = probability that the current run of losses has length j and no run of k occurred.
  let state = new Array<number>(k).fill(0);
  state[0] = 1;
  let reached = 0;
  for (let round = 0; round < n; round += 1) {
    const next = new Array<number>(k).fill(0);
    for (let j = 0; j < k; j += 1) {
      const mass = state[j] ?? 0;
      next[0] = (next[0] ?? 0) + mass * (1 - q);
      if (j + 1 === k) reached += mass * q;
      else next[j + 1] = (next[j + 1] ?? 0) + mass * q;
    }
    state = next;
  }
  return reached;
}
