import { identity, multiply, type Matrix } from '../linalg/index.ts';
import type { Random } from '../random/index.ts';
import { stepDistribution, totalVariation } from './markov.ts';

/** P^n by repeated squaring. */
export function matrixPower(transition: Matrix, steps: number): Matrix {
  let result = identity(transition.length);
  let base = transition.map((row) => [...row]);
  let remaining = Math.max(0, Math.floor(steps));
  while (remaining > 0) {
    if (remaining % 2 === 1) result = multiply(result, base);
    remaining = Math.floor(remaining / 2);
    if (remaining > 0) base = multiply(base, base);
  }
  return result;
}

/** The distributions mu_0, mu_0 P, ..., mu_0 P^steps. */
export function distributionPath(
  initial: readonly number[],
  transition: Matrix,
  steps: number,
): number[][] {
  const path = [[...initial]];
  for (let n = 0; n < steps; n += 1) {
    path.push(stepDistribution(path[path.length - 1] ?? initial, transition));
  }
  return path;
}

/**
 * Worst-case distance to stationarity d(n) = max_i TV(P^n(i, .), pi) for
 * n = 0, ..., steps. Each row of P^n evolves as its own distribution.
 */
export function worstCaseDistances(
  transition: Matrix,
  stationary: readonly number[],
  steps: number,
): number[] {
  const size = transition.length;
  let rows = identity(size);
  const distances: number[] = [];
  for (let n = 0; n <= steps; n += 1) {
    distances.push(Math.max(...rows.map((row) => totalVariation(row, stationary))));
    rows = rows.map((row) => stepDistribution(row, transition));
  }
  return distances;
}

/** Smallest n with d(n) <= epsilon, or null if it is not reached within maxSteps. */
export function mixingTime(
  transition: Matrix,
  stationary: readonly number[],
  epsilon = 0.25,
  maxSteps = 100_000,
): number | null {
  const size = transition.length;
  let rows = identity(size);
  for (let n = 0; n <= maxSteps; n += 1) {
    if (Math.max(...rows.map((row) => totalVariation(row, stationary))) <= epsilon) return n;
    rows = rows.map((row) => stepDistribution(row, transition));
  }
  return null;
}

const SQUARINGS = 40;

/**
 * Largest modulus among the eigenvalues of P other than the eigenvalue 1 of
 * pi: the spectral radius of P - 1 pi, estimated with Gelfand's formula
 * rho = lim ||A^m||^(1/m) along m = 2^k. Working with norms instead of
 * eigenvectors handles complex and repeated eigenvalues of non-symmetric
 * matrices alike.
 */
export function secondEigenvalueModulus(transition: Matrix, stationary: readonly number[]): number {
  let current = transition.map((row) => row.map((value, j) => value - (stationary[j] ?? 0)));
  let logNorm = 0;
  let exponent = 1;
  for (let k = 0; k <= SQUARINGS; k += 1) {
    const norm = Math.max(...current.map((row) => row.reduce((s, v) => s + Math.abs(v), 0)));
    if (norm < 1e-300) return 0;
    logNorm += Math.log(norm) / exponent;
    if (k === SQUARINGS) break;
    current = current.map((row) => row.map((value) => value / norm));
    current = multiply(current, current);
    exponent *= 2;
  }
  const rho = Math.exp(logNorm);
  // Rounding in pi leaves a residual of order 1e-15; anything below is zero.
  return rho < 1e-9 ? 0 : Math.min(1, rho);
}

export interface FlowPair {
  i: number;
  j: number;
  /** Long-run frequency of the transition i to j: pi_i P_ij. */
  forward: number;
  /** Long-run frequency of the transition j to i: pi_j P_ji. */
  backward: number;
}

/** Probability flows across every pair of states joined by at least one transition. */
export function detailedBalanceFlows(
  transition: Matrix,
  stationary: readonly number[],
): FlowPair[] {
  const pairs: FlowPair[] = [];
  const size = transition.length;
  for (let i = 0; i < size; i += 1) {
    for (let j = i + 1; j < size; j += 1) {
      const forward = (stationary[i] ?? 0) * (transition[i]?.[j] ?? 0);
      const backward = (stationary[j] ?? 0) * (transition[j]?.[i] ?? 0);
      if (forward > 0 || backward > 0) pairs.push({ i, j, forward, backward });
    }
  }
  return pairs;
}

export function isReversible(
  transition: Matrix,
  stationary: readonly number[],
  tolerance = 1e-9,
): boolean {
  return detailedBalanceFlows(transition, stationary).every(
    ({ forward, backward }) => Math.abs(forward - backward) <= tolerance,
  );
}

/** Time-reversed chain: P*_ij = pi_j P_ji / pi_i. */
export function reversedChain(transition: Matrix, stationary: readonly number[]): Matrix {
  return transition.map((row, i) =>
    row.map((_, j) => {
      const pi = stationary[i] ?? 0;
      return pi > 0 ? ((stationary[j] ?? 0) * (transition[j]?.[i] ?? 0)) / pi : 0;
    }),
  );
}

function sampleRow(row: readonly number[], random: Random): number {
  return random.categorical(row);
}

export interface CouplingRun {
  /** Positions of the two copies, step by step, until and including the meeting time. */
  first: number[];
  second: number[];
  /** Meeting time, or null if the copies did not meet within maxSteps. */
  time: number | null;
}

/**
 * Doeblin coupling: two copies started at x and y move independently until
 * they occupy the same state and from then on move together. Each copy is a
 * faithful realization of the chain, so P(T > n) bounds the distance between
 * the laws started at x and y after n steps.
 */
export function coupleChains(
  transition: Matrix,
  x: number,
  y: number,
  random: Random,
  maxSteps: number,
): CouplingRun {
  const first = [x];
  const second = [y];
  let a = x;
  let b = y;
  for (let n = 0; n < maxSteps; n += 1) {
    if (a === b) return { first, second, time: n };
    a = sampleRow(transition[a] ?? [], random);
    b = sampleRow(transition[b] ?? [], random);
    first.push(a);
    second.push(b);
  }
  return { first, second, time: a === b ? maxSteps : null };
}

/** TV(mu_x P^n, mu_y P^n) for n = 0, ..., steps, the quantity the coupling bounds. */
export function pairDistances(transition: Matrix, x: number, y: number, steps: number): number[] {
  const size = transition.length;
  let p: number[] = Array.from({ length: size }, (_, i) => (i === x ? 1 : 0));
  let q: number[] = Array.from({ length: size }, (_, i) => (i === y ? 1 : 0));
  const distances: number[] = [];
  for (let n = 0; n <= steps; n += 1) {
    distances.push(totalVariation(p, q));
    p = stepDistribution(p, transition);
    q = stepDistribution(q, transition);
  }
  return distances;
}

/** Lazy version (I + P) / 2, aperiodic with the same stationary distribution. */
export function lazyChain(transition: Matrix, holding = 0.5): Matrix {
  return transition.map((row, i) =>
    row.map((value, j) => (1 - holding) * value + (i === j ? holding : 0)),
  );
}
