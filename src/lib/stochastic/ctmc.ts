import { identity, multiply, solve, type Matrix } from '../linalg/index.ts';
import type { Random } from '../random/index.ts';

/**
 * Generator matrix from nonnegative off-diagonal rates: q_ij = rate i to j
 * for i != j and q_ii = -sum of the other entries of row i, so rows sum to 0.
 */
export function generatorFromRates(rates: Matrix): Matrix {
  return rates.map((row, i) => {
    const out = row.reduce((total, rate, j) => (j === i ? total : total + Math.max(0, rate)), 0);
    return row.map((rate, j) => (j === i ? -out : Math.max(0, rate)));
  });
}

/** Total exit rates q_i = -q_ii. */
export function exitRates(generator: Matrix): number[] {
  return generator.map((row, i) => -(row[i] ?? 0));
}

/**
 * Jump chain of a generator: P_ij = q_ij / q_i for i != j and P_ii = 0. An
 * absorbing state (q_i = 0) stays where it is.
 */
export function embeddedChain(generator: Matrix): Matrix {
  return generator.map((row, i) => {
    const out = -(row[i] ?? 0);
    if (out <= 0) return row.map((_, j) => (j === i ? 1 : 0));
    return row.map((rate, j) => (j === i ? 0 : rate / out));
  });
}

function infinityNorm(matrix: Matrix): number {
  return Math.max(...matrix.map((row) => row.reduce((total, v) => total + Math.abs(v), 0)));
}

/**
 * Matrix exponential e^{tQ} by scaling and squaring: tQ is divided by 2^s
 * until its norm is below 1/2, the Taylor series is summed to machine
 * precision and the result is squared s times.
 */
export function matrixExponential(generator: Matrix, t: number): Matrix {
  const size = generator.length;
  const scaled = generator.map((row) => row.map((value) => value * t));
  const norm = infinityNorm(scaled);
  const squarings = norm > 0.5 ? Math.ceil(Math.log2(norm / 0.5)) : 0;
  const factor = 2 ** squarings;
  const a = scaled.map((row) => row.map((value) => value / factor));
  let result = identity(size);
  let term = identity(size);
  for (let k = 1; k <= 30; k += 1) {
    term = multiply(term, a).map((row) => row.map((value) => value / k));
    result = result.map((row, i) => row.map((value, j) => value + (term[i]?.[j] ?? 0)));
    if (infinityNorm(term) < 1e-17) break;
  }
  for (let s = 0; s < squarings; s += 1) result = multiply(result, result);
  return result;
}

/**
 * Stationary distribution of an irreducible generator: the probability
 * vector pi with pi Q = 0. Returns null when the system is singular.
 */
export function ctmcStationary(generator: Matrix): number[] | null {
  const size = generator.length;
  const system = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => (i === size - 1 ? 1 : (generator[j]?.[i] ?? 0))),
  );
  const rhs = Array.from({ length: size }, (_, i) => (i === size - 1 ? 1 : 0));
  const solution = solve(system, rhs);
  if (!solution || solution.some((value) => value < -1e-9)) return null;
  return solution.map((value) => Math.max(0, value));
}

export interface Jump {
  /** Time at which the chain enters `state`. */
  time: number;
  state: number;
}

/**
 * Path of a continuous-time Markov chain on [0, horizon]: in state i it waits
 * an Exp(q_i) time and then jumps to j with probability q_ij / q_i. The first
 * entry is (0, start). At most maxJumps jumps are generated.
 */
export function simulateCtmc(
  generator: Matrix,
  start: number,
  horizon: number,
  random: Random,
  maxJumps = 100_000,
): Jump[] {
  const jumps: Jump[] = [{ time: 0, state: start }];
  const rates = exitRates(generator);
  const chain = embeddedChain(generator);
  let state = start;
  let time = 0;
  while (jumps.length <= maxJumps) {
    const rate = rates[state] ?? 0;
    if (rate <= 0) break;
    time += random.exponential(rate);
    if (time > horizon) break;
    state = random.categorical(chain[state] ?? []);
    jumps.push({ time, state });
  }
  return jumps;
}

/** State of a simulated path at time t. */
export function stateAt(jumps: readonly Jump[], t: number): number {
  let lo = 0;
  let hi = jumps.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((jumps[mid]?.time ?? Infinity) <= t) lo = mid;
    else hi = mid - 1;
  }
  return jumps[lo]?.state ?? 0;
}

/** Time spent in each state on [0, horizon]. */
export function occupationTimes(jumps: readonly Jump[], horizon: number, size: number): number[] {
  const totals = new Array<number>(size).fill(0);
  jumps.forEach((jump, index) => {
    if (jump.time >= horizon) return;
    const end = Math.min(horizon, jumps[index + 1]?.time ?? horizon);
    totals[jump.state] = (totals[jump.state] ?? 0) + (end - jump.time);
  });
  return totals;
}

/** Completed holding times grouped by state; the last, censored sojourn is left out. */
export function holdingTimes(jumps: readonly Jump[], size: number): number[][] {
  const result = Array.from({ length: size }, () => [] as number[]);
  for (let index = 0; index + 1 < jumps.length; index += 1) {
    const jump = jumps[index];
    const next = jumps[index + 1];
    if (jump && next) result[jump.state]?.push(next.time - jump.time);
  }
  return result;
}

/**
 * Stationary distribution of a birth-death chain on {0, ..., N} by detailed
 * balance: pi_{n+1} mu_{n+1} = pi_n lambda_n, so pi_n is proportional to
 * prod_{k<n} lambda_k / mu_{k+1}. `birth[n]` is lambda_n and `death[n]` is mu_n.
 */
export function birthDeathStationary(birth: readonly number[], death: readonly number[]): number[] {
  const size = birth.length;
  const weights = [1];
  for (let n = 1; n < size; n += 1) {
    const previous = weights[n - 1] ?? 0;
    const mu = death[n] ?? 0;
    weights.push(mu > 0 ? (previous * (birth[n - 1] ?? 0)) / mu : 0);
  }
  const total = weights.reduce((sum, value) => sum + value, 0);
  return weights.map((value) => value / total);
}

/** Generator of a birth-death chain on {0, ..., N}. */
export function birthDeathGenerator(birth: readonly number[], death: readonly number[]): Matrix {
  const size = birth.length;
  const rates = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => {
      if (j === i + 1) return birth[i] ?? 0;
      if (j === i - 1) return death[i] ?? 0;
      return 0;
    }),
  );
  return generatorFromRates(rates);
}

/**
 * Long-run fraction of time in each state of a semi-Markov process:
 * nu_i m_i / sum_j nu_j m_j, with nu the stationary distribution of the
 * embedded chain and m_i the mean holding time in state i.
 */
export function semiMarkovTimeFractions(
  embeddedStationary: readonly number[],
  meanHolding: readonly number[],
): number[] {
  const weights = embeddedStationary.map((nu, i) => nu * (meanHolding[i] ?? 0));
  const total = weights.reduce((sum, value) => sum + value, 0);
  return weights.map((value) => (total > 0 ? value / total : 0));
}
