/**
 * Bayesian nonparametrics: the Chinese restaurant process, the
 * stick-breaking construction of a Dirichlet process, draws of a Dirichlet
 * process with a normal base measure, a collapsed Gibbs sampler for a
 * Dirichlet process mixture of normals, and the Indian buffet process.
 */
import type { Random } from '../random/index.ts';

export interface CrpStep {
  /** Table chosen by the arriving customer (a new table gets the next index). */
  table: number;
  /** Probabilities of each existing table and, last, of a new table. */
  probabilities: number[];
  /** Occupancy of every table after the customer sits. */
  counts: number[];
}

/**
 * Chinese restaurant process with concentration alpha: customer n + 1 sits
 * at table k with probability n_k / (n + alpha) and at a new table with
 * probability alpha / (n + alpha).
 */
export function chineseRestaurant(random: Random, alpha: number, customers: number): CrpStep[] {
  const counts: number[] = [];
  const out: CrpStep[] = [];
  for (let n = 0; n < customers; n += 1) {
    const probabilities = [...counts.map((c) => c / (n + alpha)), alpha / (n + alpha)];
    const table = random.categorical(probabilities);
    if (table === counts.length) counts.push(1);
    else counts[table] = (counts[table] ?? 0) + 1;
    out.push({ table, probabilities, counts: [...counts] });
  }
  return out;
}

/** Expected number of tables after n customers: sum over i < n of alpha / (alpha + i). */
export function expectedTables(alpha: number, n: number): number {
  let s = 0;
  for (let i = 0; i < n; i += 1) s += alpha / (alpha + i);
  return s;
}

/**
 * Stick-breaking weights: V_k ~ Beta(1, alpha) and w_k = V_k prod_{j<k}
 * (1 - V_j), until the remaining stick is shorter than `tolerance` or
 * `maxPieces` pieces have been broken off.
 */
export function stickBreaking(
  random: Random,
  alpha: number,
  maxPieces: number,
  tolerance = 1e-3,
): { fractions: number[]; weights: number[]; remaining: number } {
  const fractions: number[] = [];
  const weights: number[] = [];
  let remaining = 1;
  while (weights.length < maxPieces && remaining > tolerance) {
    const v = random.beta(1, alpha);
    fractions.push(v);
    weights.push(remaining * v);
    remaining *= 1 - v;
  }
  return { fractions, weights, remaining };
}

/** Atoms and weights of a truncated Dirichlet process draw with base measure N(mean, sd^2). */
export function dirichletProcessDraw(
  random: Random,
  alpha: number,
  base: { mean: number; sd: number },
  maxPieces: number,
): { atoms: number[]; weights: number[] } {
  const { weights } = stickBreaking(random, alpha, maxPieces);
  return { atoms: weights.map(() => random.normal(base.mean, base.sd)), weights };
}

export interface DpmmState {
  /** Cluster label of each observation. */
  labels: number[];
  /** Posterior mean of each cluster's location, indexed by label. */
  means: number[];
  counts: number[];
}

/**
 * Collapsed Gibbs sampler (Neal's algorithm 3) for a Dirichlet process
 * mixture of N(mu_k, sigma2) with known sigma2 and base N(m0, tau2): each
 * point is removed and reassigned to an existing cluster in proportion to
 * n_k times the predictive density of the cluster, or to a new cluster in
 * proportion to alpha times the prior predictive.
 */
export function dpMixtureGibbs(
  random: Random,
  data: readonly number[],
  alpha: number,
  sigma2: number,
  base: { mean: number; variance: number },
  sweeps: number,
): DpmmState[] {
  const normalPdf = (x: number, m: number, v: number) =>
    Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
  let labels = data.map(() => 0);
  const stats = () => {
    const k = Math.max(...labels) + 1;
    const counts = new Array<number>(k).fill(0);
    const sums = new Array<number>(k).fill(0);
    labels.forEach((l, i) => {
      counts[l] = (counts[l] ?? 0) + 1;
      sums[l] = (sums[l] ?? 0) + (data[i] ?? 0);
    });
    return { counts, sums };
  };
  const posteriorOf = (count: number, sum: number) => {
    const precision = 1 / base.variance + count / sigma2;
    return {
      mean: (base.mean / base.variance + sum / sigma2) / precision,
      variance: 1 / precision,
    };
  };
  const relabel = () => {
    const map = new Map<number, number>();
    labels = labels.map((l) => {
      if (!map.has(l)) map.set(l, map.size);
      return map.get(l) ?? 0;
    });
  };
  const snapshot = (): DpmmState => {
    const { counts, sums } = stats();
    return {
      labels: [...labels],
      counts,
      means: counts.map((c, k) => posteriorOf(c, sums[k] ?? 0).mean),
    };
  };
  const out: DpmmState[] = [snapshot()];
  for (let s = 0; s < sweeps; s += 1) {
    for (let i = 0; i < data.length; i += 1) {
      const x = data[i] ?? 0;
      labels[i] = -1;
      const k = Math.max(0, ...labels) + 1;
      const counts = new Array<number>(k).fill(0);
      const sums = new Array<number>(k).fill(0);
      labels.forEach((l, j) => {
        if (l < 0) return;
        counts[l] = (counts[l] ?? 0) + 1;
        sums[l] = (sums[l] ?? 0) + (data[j] ?? 0);
      });
      const weights = counts.map((c, c2) => {
        if (c === 0) return 0;
        const p = posteriorOf(c, sums[c2] ?? 0);
        return c * normalPdf(x, p.mean, p.variance + sigma2);
      });
      weights.push(alpha * normalPdf(x, base.mean, base.variance + sigma2));
      const choice = random.categorical(weights);
      labels[i] = choice;
      relabel();
    }
    out.push(snapshot());
  }
  return out;
}

/**
 * Indian buffet process with parameter alpha: customer i takes each
 * previously sampled dish k with probability m_k / i and then Poisson(alpha
 * / i) new dishes. Returns the binary customer by dish matrix.
 */
export function indianBuffet(random: Random, alpha: number, customers: number): number[][] {
  const rows: number[][] = [];
  const popularity: number[] = [];
  for (let i = 1; i <= customers; i += 1) {
    const row = popularity.map((m) => (random.uniform() < m / i ? 1 : 0));
    row.forEach((v, k) => {
      popularity[k] = (popularity[k] ?? 0) + v;
    });
    const fresh = random.poisson(alpha / i);
    for (let d = 0; d < fresh; d += 1) {
      row.push(1);
      popularity.push(1);
    }
    rows.push(row);
  }
  const dishes = popularity.length;
  return rows.map((r) => [...r, ...new Array<number>(dishes - r.length).fill(0)]);
}
