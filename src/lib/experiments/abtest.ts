import { Random } from '../random/index.ts';
import {
  regularizedGammaQ,
  standardNormalCdf,
  standardNormalQuantile,
} from '../distributions/special.ts';

export interface ProportionTest {
  pA: number;
  pB: number;
  difference: number;
  se: number;
  z: number;
  pValue: number;
  lower: number;
  upper: number;
}

/**
 * Two-proportion z test with pooled standard error for the statistic and
 * unpooled standard error for the confidence interval of pB - pA.
 */
export function twoProportionTest(
  successesA: number,
  nA: number,
  successesB: number,
  nB: number,
  confidence = 0.95,
): ProportionTest {
  const pA = nA > 0 ? successesA / nA : 0;
  const pB = nB > 0 ? successesB / nB : 0;
  const pooled = nA + nB > 0 ? (successesA + successesB) / (nA + nB) : 0;
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / Math.max(1, nA) + 1 / Math.max(1, nB)));
  const se = Math.sqrt((pA * (1 - pA)) / Math.max(1, nA) + (pB * (1 - pB)) / Math.max(1, nB));
  const difference = pB - pA;
  const z = sePooled > 0 ? difference / sePooled : 0;
  const pValue = 2 * (1 - standardNormalCdf(Math.abs(z)));
  const q = standardNormalQuantile(1 - (1 - confidence) / 2);
  return {
    pA,
    pB,
    difference,
    se,
    z,
    pValue,
    lower: difference - q * se,
    upper: difference + q * se,
  };
}

export interface RelativeLift {
  /** Estimated relative change pB / pA - 1. */
  value: number;
  /** Delta-method standard error of the relative change. */
  se: number;
  lower: number;
  upper: number;
}

/**
 * Relative change of B over A with a delta-method interval. Dividing the
 * difference interval by the observed pA would treat pA as known and make the
 * interval too narrow; the delta method adds the variability of the divisor:
 * Var(r) = Var(pB) / pA^2 + pB^2 Var(pA) / pA^4.
 */
export function relativeLift(
  successesA: number,
  nA: number,
  successesB: number,
  nB: number,
  confidence = 0.95,
): RelativeLift {
  const pA = nA > 0 ? successesA / nA : 0;
  const pB = nB > 0 ? successesB / nB : 0;
  if (pA <= 0) return { value: 0, se: Infinity, lower: -Infinity, upper: Infinity };
  const varA = (pA * (1 - pA)) / Math.max(1, nA);
  const varB = (pB * (1 - pB)) / Math.max(1, nB);
  const se = Math.sqrt(varB / pA ** 2 + (pB ** 2 * varA) / pA ** 4);
  const value = pB / pA - 1;
  const q = standardNormalQuantile(1 - (1 - confidence) / 2);
  return { value, se, lower: value - q * se, upper: value + q * se };
}

/** Two-sided p-value of a z statistic. */
export function zPValue(z: number): number {
  return 2 * (1 - standardNormalCdf(Math.abs(z)));
}

/** Chi-square goodness-of-fit p-value for a split of counts against expected shares (sample ratio mismatch). */
export function sampleRatioTest(
  counts: readonly number[],
  shares: readonly number[],
): { chi2: number; pValue: number } {
  const total = counts.reduce((a, b) => a + b, 0);
  const shareSum = shares.reduce((a, b) => a + b, 0);
  const chi2 = counts.reduce((acc, c, i) => {
    const expected = (total * (shares[i] ?? 0)) / shareSum;
    return expected > 0 ? acc + (c - expected) ** 2 / expected : acc;
  }, 0);
  const df = counts.length - 1;
  return { chi2, pValue: regularizedGammaQ(df / 2, chi2 / 2) };
}

export type BoundaryKind = 'pocock' | 'obrien-fleming';

/**
 * Constants of group sequential designs with K equally spaced looks and
 * two-sided α = 0.05 (Jennison and Turnbull tables). Pocock uses a constant
 * boundary c; O'Brien-Fleming uses c √(K/k) at look k.
 */
const POCOCK: Record<number, number> = {
  1: 1.96,
  2: 2.178,
  3: 2.289,
  4: 2.361,
  5: 2.413,
  6: 2.453,
  8: 2.512,
  10: 2.555,
};
const OBRIEN_FLEMING: Record<number, number> = {
  1: 1.96,
  2: 1.977,
  3: 2.004,
  4: 2.024,
  5: 2.04,
  6: 2.053,
  8: 2.072,
  10: 2.087,
};

export const SEQUENTIAL_LOOKS = [1, 2, 3, 4, 5, 6, 8, 10] as const;

export function sequentialBoundary(kind: BoundaryKind, looks: number, k: number): number {
  const table = kind === 'pocock' ? POCOCK : OBRIEN_FLEMING;
  const c = table[looks] ?? 1.96;
  return kind === 'pocock' ? c : c * Math.sqrt(looks / k);
}

export interface SprtLimits {
  /** Upper threshold log((1 - β)/α): crossing it accepts H1. */
  upper: number;
  /** Lower threshold log(β/(1 - α)): crossing it accepts H0. */
  lower: number;
}

/** Wald's approximate SPRT thresholds on the log likelihood ratio. */
export function sprtLimits(alpha: number, beta: number): SprtLimits {
  return { upper: Math.log((1 - beta) / alpha), lower: Math.log(beta / (1 - alpha)) };
}

/** Log likelihood ratio contribution of one Bernoulli observation for p1 against p0. */
export function bernoulliLogLikelihoodRatio(x: 0 | 1, p0: number, p1: number): number {
  return x === 1 ? Math.log(p1 / p0) : Math.log((1 - p1) / (1 - p0));
}

/** CUPED coefficient θ = Cov(X, Y) / Var(X) estimated from paired pre and post values. */
export function cupedTheta(pre: readonly number[], post: readonly number[]): number {
  const n = Math.min(pre.length, post.length);
  if (n < 2) return 0;
  const mx = pre.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const my = post.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let cov = 0;
  let vx = 0;
  for (let i = 0; i < n; i += 1) {
    cov += ((pre[i] ?? 0) - mx) * ((post[i] ?? 0) - my);
    vx += ((pre[i] ?? 0) - mx) ** 2;
  }
  return vx === 0 ? 0 : cov / vx;
}

/** CUPED-adjusted values Y - θ (X - mean X). */
export function cupedAdjust(
  pre: readonly number[],
  post: readonly number[],
  theta: number,
  preMean: number,
): number[] {
  return post.map((y, i) => y - theta * ((pre[i] ?? preMean) - preMean));
}

export interface CommunityNetwork {
  community: number[];
  neighbors: number[][];
  /** Positions in [0, 1]² for drawing, grouped by community. */
  x: number[];
  y: number[];
}

/** Users split into communities with dense ties inside each community and few ties across. */
export function communityNetwork(
  users: number,
  communities: number,
  random: Random,
): CommunityNetwork {
  const community = Array.from({ length: users }, (_, i) => i % communities);
  const columns = Math.ceil(Math.sqrt(communities * 1.6));
  const rows = Math.ceil(communities / columns);
  const x: number[] = [];
  const y: number[] = [];
  community.forEach((c) => {
    const cx = ((c % columns) + 0.5) / columns;
    const cy = (Math.floor(c / columns) + 0.5) / rows;
    const angle = random.uniform(0, 2 * Math.PI);
    const radius = Math.sqrt(random.next()) * 0.38;
    x.push(cx + (radius * Math.cos(angle)) / columns);
    y.push(cy + (radius * Math.sin(angle)) / rows);
  });
  const neighbors = Array.from({ length: users }, () => [] as number[]);
  const perCommunity = users / communities;
  const pIn = Math.min(1, 4 / perCommunity);
  const pOut = 0.4 / users;
  for (let i = 0; i < users; i += 1) {
    for (let j = i + 1; j < users; j += 1) {
      const p = community[i] === community[j] ? pIn : pOut;
      if (random.next() < p) {
        neighbors[i]?.push(j);
        neighbors[j]?.push(i);
      }
    }
  }
  return { community, neighbors, x, y };
}

/**
 * One experiment on a network with spillover: each user's outcome rises by the
 * direct effect if treated plus a share of it times the fraction of treated
 * neighbors. Returns the assignment and the difference in means.
 */
export function interferenceExperiment(
  network: CommunityNetwork,
  spec: { effect: number; spillover: number; noise: number },
  byCommunity: boolean,
  random: Random,
): { treated: boolean[]; estimate: number } {
  const communities = Math.max(...network.community) + 1;
  // Half of the communities are treated, so both arms always exist.
  const arms = random.shuffle(
    Array.from({ length: communities }, (_, c) => c < Math.floor(communities / 2)),
  );
  const treated = network.community.map((c) =>
    byCommunity ? (arms[c] ?? false) : random.next() < 0.5,
  );
  const y = network.neighbors.map((list, i) => {
    const exposure = list.length === 0 ? 0 : list.filter((j) => treated[j]).length / list.length;
    return (
      (treated[i] ? spec.effect : 0) +
      spec.spillover * spec.effect * exposure +
      spec.noise * random.normal()
    );
  });
  const mean = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : Number.NaN;
  const estimate = mean(y.filter((_, i) => treated[i])) - mean(y.filter((_, i) => !treated[i]));
  return { treated, estimate };
}
