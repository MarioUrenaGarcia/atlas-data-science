/**
 * Closed-form results for Markovian queues and the M/G/1 queue. Rates are
 * per unit of time: lambda is the arrival rate and mu the service rate of
 * one server, so the mean service time is 1 / mu.
 */

/** Long-run performance measures of a queue in steady state. */
export interface QueueMetrics {
  /** Utilization of each server, lambda_eff / (c mu). */
  rho: number;
  /** Mean number in the system. */
  L: number;
  /** Mean number waiting in line. */
  Lq: number;
  /** Mean time in the system. */
  W: number;
  /** Mean time waiting in line. */
  Wq: number;
  /** Probability that an arriving customer has to wait. */
  pWait: number;
  /** Probability that an arriving customer is turned away (finite capacity). */
  pBlock: number;
  /** Rate of customers that actually enter. */
  lambdaEff: number;
}

/** Steady-state metrics of M/M/1, or null when rho >= 1 and no steady state exists. */
export function mm1Metrics(lambda: number, mu: number): QueueMetrics | null {
  const rho = lambda / mu;
  if (!(rho < 1) || lambda <= 0) return null;
  return {
    rho,
    L: rho / (1 - rho),
    Lq: (rho * rho) / (1 - rho),
    W: 1 / (mu - lambda),
    Wq: rho / (mu - lambda),
    pWait: rho,
    pBlock: 0,
    lambdaEff: lambda,
  };
}

/** P(N = n) for a stable M/M/1 queue: geometric with ratio rho. */
export function mm1Probability(rho: number, n: number): number {
  return n < 0 ? 0 : (1 - rho) * rho ** n;
}

/**
 * Erlang B blocking probability of an M/M/c/c loss system with offered load
 * a = lambda / mu, by the stable recursion B(k) = a B(k-1) / (k + a B(k-1)).
 */
export function erlangB(c: number, a: number): number {
  let b = 1;
  for (let k = 1; k <= c; k += 1) b = (a * b) / (k + a * b);
  return b;
}

/**
 * Erlang C: probability that an arrival waits in M/M/c with offered load
 * a = lambda / mu < c. Derived from Erlang B to avoid factorial overflow.
 */
export function erlangC(c: number, a: number): number {
  if (a >= c) return 1;
  const b = erlangB(c, a);
  return (c * b) / (c - a * (1 - b));
}

/** Steady-state metrics of M/M/c, or null when lambda >= c mu. */
export function mmcMetrics(lambda: number, mu: number, c: number): QueueMetrics | null {
  const a = lambda / mu;
  const rho = a / c;
  if (!(rho < 1) || lambda <= 0) return null;
  const pWait = erlangC(c, a);
  const Wq = pWait / (c * mu - lambda);
  const W = Wq + 1 / mu;
  return { rho, L: lambda * W, Lq: lambda * Wq, W, Wq, pWait, pBlock: 0, lambdaEff: lambda };
}

/** P(N = n) for a stable M/M/c queue. */
export function mmcProbability(lambda: number, mu: number, c: number, n: number): number {
  if (n < 0) return 0;
  const a = lambda / mu;
  const rho = a / c;
  // p0 from the identity P(wait) = p_c / (1 - rho), with p_c = p0 a^c / c!.
  let term = 1;
  let sum = 1;
  for (let k = 1; k < c; k += 1) {
    term *= a / k;
    sum += term;
  }
  const pcOverP0 = (term * a) / c;
  const p0 = 1 / (sum + pcOverP0 / (1 - rho));
  if (n <= c) {
    let value = p0;
    for (let k = 1; k <= n; k += 1) value *= a / k;
    return value;
  }
  return p0 * pcOverP0 * rho ** (n - c);
}

/**
 * Stationary distribution of M/M/c/K (c servers, at most K customers in the
 * system), a birth-death chain truncated at K.
 */
export function mmckDistribution(lambda: number, mu: number, c: number, K: number): number[] {
  const weights = [1];
  for (let n = 1; n <= K; n += 1) {
    const previous = weights[n - 1] ?? 0;
    weights.push((previous * lambda) / (Math.min(n, c) * mu));
  }
  const total = weights.reduce((sum, w) => sum + w, 0);
  return weights.map((w) => w / total);
}

/** Metrics of M/M/c/K, which exist for every load because the system is finite. */
export function mmckMetrics(lambda: number, mu: number, c: number, K: number): QueueMetrics {
  const p = mmckDistribution(lambda, mu, c, K);
  let L = 0;
  let Lq = 0;
  let busy = 0;
  let pWait = 0;
  p.forEach((pn, n) => {
    L += n * pn;
    Lq += Math.max(0, n - c) * pn;
    busy += Math.min(n, c) * pn;
    if (n >= c && n < K) pWait += pn;
  });
  const pBlock = p[K] ?? 0;
  const lambdaEff = lambda * (1 - pBlock);
  return {
    rho: busy / c,
    L,
    Lq,
    W: L / lambdaEff,
    Wq: Lq / lambdaEff,
    // Among customers that enter, the fraction that finds every server busy.
    pWait: pBlock < 1 ? pWait / (1 - pBlock) : 1,
    pBlock,
    lambdaEff,
  };
}

/** M/M/infinity (also M/G/infinity): the number in the system is Poisson with mean lambda E[S]. */
export function mmInfinityMetrics(lambda: number, mu: number): QueueMetrics {
  const a = lambda / mu;
  return { rho: 0, L: a, Lq: 0, W: 1 / mu, Wq: 0, pWait: 0, pBlock: 0, lambdaEff: lambda };
}

export function poissonProbability(mean: number, n: number): number {
  if (n < 0) return 0;
  let value = Math.exp(-mean);
  for (let k = 1; k <= n; k += 1) value *= mean / k;
  return value;
}

/**
 * Pollaczek-Khinchine formula for M/G/1 with mean service time `meanService`
 * and squared coefficient of variation `scv` = Var(S) / E[S]^2.
 */
export function mg1Metrics(lambda: number, meanService: number, scv: number): QueueMetrics | null {
  const rho = lambda * meanService;
  if (!(rho < 1) || lambda <= 0) return null;
  const secondMoment = (1 + scv) * meanService * meanService;
  const Wq = (lambda * secondMoment) / (2 * (1 - rho));
  const W = Wq + meanService;
  return { rho, L: lambda * W, Lq: lambda * Wq, W, Wq, pWait: rho, pBlock: 0, lambdaEff: lambda };
}

/**
 * Kingman's approximation for the mean wait in G/G/1, given the squared
 * coefficients of variation of interarrival and service times. It is exact
 * for M/G/1 (ca2 = 1) and accurate in heavy traffic.
 */
export function kingmanWait(lambda: number, meanService: number, ca2: number, cs2: number): number {
  const rho = lambda * meanService;
  if (!(rho < 1)) return Number.POSITIVE_INFINITY;
  return (rho / (1 - rho)) * ((ca2 + cs2) / 2) * meanService;
}

/** One station of an open Jackson network. */
export interface JacksonStation {
  /** Rate of arrivals from outside the network. */
  external: number;
  /** Service rate of each server. */
  mu: number;
  servers: number;
}

export interface JacksonResult {
  /** Total arrival rate at each station, solution of the traffic equations. */
  lambda: number[];
  /** Metrics of each station as an independent M/M/c queue, null if unstable. */
  stations: (QueueMetrics | null)[];
  stable: boolean;
  /** Mean number in the whole network. */
  L: number;
  /** Mean time in the network per external arrival, by Little's law. */
  W: number;
}

/**
 * Solves the traffic equations lambda_j = gamma_j + sum_i lambda_i P_ij of an
 * open Jackson network, where routing[i][j] is the probability of moving
 * from station i to station j and the remaining mass leaves the network.
 * Gauss-Jordan elimination on (I - P^T) lambda = gamma.
 */
export function trafficEquations(external: readonly number[], routing: readonly number[][]): number[] {
  const k = external.length;
  const m = Array.from({ length: k }, (_, j) => [
    ...Array.from({ length: k }, (_, i) => (i === j ? 1 : 0) - (routing[i]?.[j] ?? 0)),
    external[j] ?? 0,
  ]);
  for (let col = 0; col < k; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < k; row += 1)
      if (Math.abs(m[row]?.[col] ?? 0) > Math.abs(m[pivot]?.[col] ?? 0)) pivot = row;
    const swap = m[col];
    m[col] = m[pivot] as number[];
    m[pivot] = swap as number[];
    const pivotRow = m[col] as number[];
    const p = pivotRow[col] ?? 0;
    if (Math.abs(p) < 1e-14) throw new Error('la red no es abierta: algún cliente nunca sale');
    for (let c = col; c <= k; c += 1) pivotRow[c] = (pivotRow[c] ?? 0) / p;
    for (let row = 0; row < k; row += 1) {
      if (row === col) continue;
      const r = m[row] as number[];
      const factor = r[col] ?? 0;
      if (factor === 0) continue;
      for (let c = col; c <= k; c += 1) r[c] = (r[c] ?? 0) - factor * (pivotRow[c] ?? 0);
    }
  }
  return m.map((row) => row[k] ?? 0);
}

/** Jackson's theorem: each station behaves as an independent M/M/c queue. */
export function jacksonNetwork(
  stations: readonly JacksonStation[],
  routing: readonly number[][],
): JacksonResult {
  const lambda = trafficEquations(
    stations.map((s) => s.external),
    routing,
  );
  const metrics = stations.map((s, i) => mmcMetrics(lambda[i] ?? 0, s.mu, s.servers));
  const stable = metrics.every((m) => m !== null);
  const L = stable ? metrics.reduce((sum, m) => sum + (m?.L ?? 0), 0) : Number.POSITIVE_INFINITY;
  const gamma = stations.reduce((sum, s) => sum + s.external, 0);
  return { lambda, stations: metrics, stable, L, W: L / gamma };
}

/** Product-form probability P(N_1 = n_1, ..., N_k = n_k) of a stable Jackson network. */
export function jacksonJointProbability(
  stations: readonly JacksonStation[],
  lambda: readonly number[],
  counts: readonly number[],
): number {
  return counts.reduce(
    (product, n, i) =>
      product *
      mmcProbability(lambda[i] ?? 0, stations[i]?.mu ?? 1, stations[i]?.servers ?? 1, n),
    1,
  );
}
