import { identity, inverse, multiplyVector, type Matrix } from '../linalg/index.ts';

/**
 * Structural analysis of finite Markov chains: which states reach which,
 * communication classes, periods, absorbing states and the fundamental
 * matrix. Transitions below EDGE_TOLERANCE are treated as absent so that
 * rounding noise never creates spurious edges.
 */

export const EDGE_TOLERANCE = 1e-12;

function hasEdge(transition: Matrix, i: number, j: number): boolean {
  return (transition[i]?.[j] ?? 0) > EDGE_TOLERANCE;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y > 0) [x, y] = [y, x % y];
  return x;
}

/**
 * Length of the shortest path from i to j with at least one step, for every
 * pair. Infinity when j cannot be reached from i. The diagonal holds the
 * shortest return time, not zero.
 */
export function shortestPathLengths(transition: Matrix): number[][] {
  const size = transition.length;
  return Array.from({ length: size }, (_, start) => {
    const distance = new Array<number>(size).fill(Infinity);
    let frontier = [start];
    let length = 0;
    const seen = new Array<boolean>(size).fill(false);
    while (frontier.length > 0) {
      length += 1;
      const next: number[] = [];
      for (const u of frontier) {
        for (let v = 0; v < size; v += 1) {
          if (!hasEdge(transition, u, v)) continue;
          if (distance[v] === Infinity) distance[v] = length;
          if (!seen[v]) {
            seen[v] = true;
            next.push(v);
          }
        }
      }
      frontier = next;
    }
    return distance;
  });
}

/** reach[i][j] is true when j can be reached from i in zero or more steps. */
export function reachability(transition: Matrix): boolean[][] {
  return shortestPathLengths(transition).map((row, i) =>
    row.map((length, j) => i === j || Number.isFinite(length)),
  );
}

export interface CommunicationClasses {
  /** Classes ordered by their smallest state; each class lists its states in order. */
  classes: number[][];
  /** Index of the class of each state. */
  classOf: number[];
  /** A class is closed when no transition leaves it. */
  closed: boolean[];
}

/** Partition of the states into classes of mutually reachable states. */
export function communicationClasses(transition: Matrix): CommunicationClasses {
  const size = transition.length;
  const reach = reachability(transition);
  const classOf = new Array<number>(size).fill(-1);
  const classes: number[][] = [];
  for (let i = 0; i < size; i += 1) {
    if (classOf[i] !== -1) continue;
    const members: number[] = [];
    for (let j = i; j < size; j += 1) {
      if (reach[i]?.[j] && reach[j]?.[i]) {
        classOf[j] = classes.length;
        members.push(j);
      }
    }
    classes.push(members);
  }
  const closed = classes.map((members) =>
    members.every((i) =>
      Array.from({ length: size }, (_, j) => j).every(
        (j) => !hasEdge(transition, i, j) || members.includes(j),
      ),
    ),
  );
  return { classes, classOf, closed };
}

export function isIrreducible(transition: Matrix): boolean {
  return communicationClasses(transition).classes.length === 1;
}

/**
 * Period of a state: the gcd of all lengths n with P^n(i, i) > 0. It is
 * computed from breadth-first levels inside the class of i: the gcd of
 * level(u) + 1 - level(v) over the edges u to v of the class equals the
 * gcd of the cycle lengths. Returns 0 when the chain can never return to i.
 */
export function statePeriod(transition: Matrix, state: number): number {
  const { classes, classOf } = communicationClasses(transition);
  const members = classes[classOf[state] ?? -1] ?? [state];
  const inClass = new Set(members);
  const level = new Map<number, number>([[state, 0]]);
  const queue = [state];
  let period = 0;
  while (queue.length > 0) {
    const u = queue.shift() as number;
    const levelU = level.get(u) ?? 0;
    for (const v of members) {
      if (!hasEdge(transition, u, v) || !inClass.has(v)) continue;
      const levelV = level.get(v);
      if (levelV === undefined) {
        level.set(v, levelU + 1);
        queue.push(v);
      } else {
        period = gcd(period, levelU + 1 - levelV);
      }
    }
  }
  return period;
}

/** Lengths n between 1 and maxLength with P^n(i, i) > 0. */
export function returnLengths(transition: Matrix, state: number, maxLength: number): number[] {
  const size = transition.length;
  let reachable = new Array<boolean>(size).fill(false);
  reachable[state] = true;
  const lengths: number[] = [];
  for (let n = 1; n <= maxLength; n += 1) {
    const next = new Array<boolean>(size).fill(false);
    for (let u = 0; u < size; u += 1) {
      if (!reachable[u]) continue;
      for (let v = 0; v < size; v += 1) if (hasEdge(transition, u, v)) next[v] = true;
    }
    reachable = next;
    if (reachable[state]) lengths.push(n);
  }
  return lengths;
}

export function absorbingStates(transition: Matrix): number[] {
  return transition.flatMap((row, i) => ((row[i] ?? 0) >= 1 - 1e-12 ? [i] : []));
}

export interface AbsorptionAnalysis {
  /** Non-absorbing states, in the order used by Q, N, B and t. */
  transient: number[];
  absorbing: number[];
  /** Transitions among transient states. */
  q: Matrix;
  /** Transitions from transient to absorbing states. */
  r: Matrix;
  /** Fundamental matrix (I - Q)^-1: expected visits to j starting from i. */
  n: Matrix;
  /** Absorption probabilities N R. */
  b: Matrix;
  /** Expected number of steps before absorption, N 1. */
  t: number[];
  /** Variance of the number of steps before absorption, (2N - I) t - t squared. */
  tVariance: number[];
}

/**
 * Canonical decomposition of an absorbing chain. Returns null when there is
 * no absorbing state or when some non-absorbing state can never be absorbed,
 * because then I - Q is singular.
 */
export function absorptionAnalysis(transition: Matrix): AbsorptionAnalysis | null {
  const absorbing = absorbingStates(transition);
  if (absorbing.length === 0) return null;
  const transient = transition.map((_, i) => i).filter((i) => !absorbing.includes(i));
  const q = transient.map((i) => transient.map((j) => transition[i]?.[j] ?? 0));
  const r = transient.map((i) => absorbing.map((j) => transition[i]?.[j] ?? 0));
  if (transient.length === 0) {
    return { transient, absorbing, q, r, n: [], b: [], t: [], tVariance: [] };
  }
  const reach = reachability(transition);
  if (transient.some((i) => !absorbing.some((a) => reach[i]?.[a]))) return null;
  const size = transient.length;
  const iMinusQ = identity(size).map((row, i) => row.map((value, j) => value - (q[i]?.[j] ?? 0)));
  const n = inverse(iMinusQ);
  if (!n) return null;
  const b = n.map((row) =>
    absorbing.map((_, k) => row.reduce((total, value, j) => total + value * (r[j]?.[k] ?? 0), 0)),
  );
  const t = n.map((row) => row.reduce((total, value) => total + value, 0));
  const nt = multiplyVector(n, t);
  const tVariance = t.map((value, i) => 2 * (nt[i] ?? 0) - value - value * value);
  return { transient, absorbing, q, r, n, b, t, tVariance };
}

export interface RecurrenceSummary {
  recurrent: boolean[];
  /** Probability of ever returning to the state after leaving it. */
  returnProbability: number[];
  /** Expected number of visits counting time zero; infinite for recurrent states. */
  expectedVisits: number[];
}

/**
 * In a finite chain a state is recurrent exactly when its class is closed.
 * For transient states the expected number of visits is the diagonal of the
 * fundamental matrix restricted to transient states, and the return
 * probability f satisfies E[visits] = 1 / (1 - f).
 */
export function recurrenceSummary(transition: Matrix): RecurrenceSummary {
  const { classOf, closed } = communicationClasses(transition);
  const size = transition.length;
  const recurrent = Array.from({ length: size }, (_, i) => closed[classOf[i] ?? 0] ?? false);
  const transient = recurrent.flatMap((value, i) => (value ? [] : [i]));
  const expectedVisits = new Array<number>(size).fill(Infinity);
  const returnProbability = new Array<number>(size).fill(1);
  if (transient.length > 0) {
    const iMinusQ = transient.map((i, a) =>
      transient.map((j, b) => (a === b ? 1 : 0) - (transition[i]?.[j] ?? 0)),
    );
    const n = inverse(iMinusQ);
    transient.forEach((state, a) => {
      const visits = n?.[a]?.[a] ?? Infinity;
      expectedVisits[state] = visits;
      returnProbability[state] = 1 - 1 / visits;
    });
  }
  return { recurrent, returnProbability, expectedVisits };
}
