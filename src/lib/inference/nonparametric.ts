import { binomial, chiSquare, normal } from '../distributions/index.ts';
import { kernelValue, median, ranks, type Kernel } from '../stats/index.ts';
import type { Alternative } from './tests.ts';

const standard = normal(0, 1);

export interface RankTestResult {
  statistic: number;
  pValue: number;
  /** Mean of the statistic under the null hypothesis. */
  nullMean: number;
  /** Standard deviation of the statistic under the null hypothesis. */
  nullSd: number;
}

function tailP(lower: number, upper: number, alternative: Alternative): number {
  switch (alternative) {
    case 'mayor':
      return Math.min(1, upper);
    case 'menor':
      return Math.min(1, lower);
    case 'dos-colas':
      return Math.min(1, 2 * Math.min(lower, upper));
  }
}

/** Exact p-value from a discrete null distribution given as probabilities of 0, 1, 2, ... */
export function exactPValue(
  distribution: readonly number[],
  observed: number,
  alternative: Alternative,
): number {
  let lower = 0;
  let upper = 0;
  // Half-integer statistics (from ties) are compared with a small tolerance.
  distribution.forEach((p, value) => {
    if (value <= observed + 1e-9) lower += p;
    if (value >= observed - 1e-9) upper += p;
  });
  return tailP(lower, upper, alternative);
}

/** Sign test: S counts the positive differences among the non-zero ones; S ~ Bin(n, 1/2). */
export function signTest(
  differences: readonly number[],
  alternative: Alternative = 'dos-colas',
): RankTestResult & { n: number } {
  const nonZero = differences.filter((d) => d !== 0);
  const n = nonZero.length;
  const s = nonZero.filter((d) => d > 0).length;
  const law = binomial(n, 0.5);
  const lower = law.cdf(s);
  const upper = 1 - law.cdf(s - 1);
  return {
    statistic: s,
    pValue: tailP(lower, upper, alternative),
    nullMean: n / 2,
    nullSd: Math.sqrt(n) / 2,
    n,
  };
}

/** Null distribution of the signed-rank sum W+ for n untied observations: P(W+ = w), w = 0..n(n+1)/2. */
export function signedRankDistribution(n: number): number[] {
  const max = (n * (n + 1)) / 2;
  let counts = new Array<number>(max + 1).fill(0);
  counts[0] = 1;
  for (let k = 1; k <= n; k += 1) {
    const next = [...counts];
    for (let w = k; w <= max; w += 1) next[w] = (next[w] ?? 0) + (counts[w - k] ?? 0);
    counts = next;
  }
  const total = 2 ** n;
  return counts.map((c) => c / total);
}

/** Wilcoxon signed-rank test. Zeros are dropped; ties in |d| get average ranks. */
export function wilcoxonSignedRank(
  differences: readonly number[],
  alternative: Alternative = 'dos-colas',
): RankTestResult & { n: number; signedRanks: number[]; exact: boolean } {
  const nonZero = differences.filter((d) => d !== 0);
  const n = nonZero.length;
  const r = ranks(nonZero.map(Math.abs));
  const signedRanks = r.map((v, i) => ((nonZero[i] as number) > 0 ? v : -v));
  const w = signedRanks.filter((v) => v > 0).reduce((a, b) => a + b, 0);
  const nullMean = (n * (n + 1)) / 4;
  const nullSd = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24);
  const ties = new Set(r).size < r.length;
  if (n <= 25 && !ties) {
    return {
      statistic: w,
      pValue: exactPValue(signedRankDistribution(n), w, alternative),
      nullMean,
      nullSd,
      n,
      signedRanks,
      exact: true,
    };
  }
  const z = (w - nullMean) / nullSd;
  return {
    statistic: w,
    pValue: tailP(standard.cdf(z), 1 - standard.cdf(z), alternative),
    nullMean,
    nullSd,
    n,
    signedRanks,
    exact: false,
  };
}

/** Null distribution of the Mann-Whitney U for sizes m and n without ties: P(U = u), u = 0..mn. */
export function mannWhitneyDistribution(m: number, n: number): number[] {
  // f[i][j][u]: number of arrangements of i x's and j y's with U = u (pairs x > y).
  let previous: number[][] = Array.from({ length: n + 1 }, () => [1]);
  for (let i = 1; i <= m; i += 1) {
    const current: number[][] = [];
    for (let j = 0; j <= n; j += 1) {
      const size = i * j + 1;
      const row = new Array<number>(size).fill(0);
      // The largest value is an x (it beats all j y's) or a y (it adds nothing).
      const fromX = previous[j] ?? [];
      fromX.forEach((c, u) => {
        row[u + j] = (row[u + j] ?? 0) + c;
      });
      if (j > 0) {
        (current[j - 1] ?? []).forEach((c, u) => {
          row[u] = (row[u] ?? 0) + c;
        });
      }
      current.push(row);
    }
    previous = current;
  }
  const counts = previous[n] ?? [1];
  const total = counts.reduce((a, b) => a + b, 0);
  return counts.map((c) => c / total);
}

/** Mann-Whitney U test: U counts the pairs (x, y) with x > y, ties counting one half. */
export function mannWhitney(
  x: readonly number[],
  y: readonly number[],
  alternative: Alternative = 'dos-colas',
): RankTestResult & { rankSumX: number; ranks: number[]; exact: boolean } {
  const m = x.length;
  const n = y.length;
  const all = ranks([...x, ...y]);
  const rankSumX = all.slice(0, m).reduce((a, b) => a + b, 0);
  const u = rankSumX - (m * (m + 1)) / 2;
  const nullMean = (m * n) / 2;
  const N = m + n;
  const tieCounts = new Map<number, number>();
  for (const v of all) tieCounts.set(v, (tieCounts.get(v) ?? 0) + 1);
  const tieTerm = [...tieCounts.values()].reduce((s, t) => s + t ** 3 - t, 0);
  const nullSd = Math.sqrt(((m * n) / 12) * (N + 1 - tieTerm / (N * (N - 1))));
  if (tieTerm === 0 && m * n <= 400) {
    return {
      statistic: u,
      pValue: exactPValue(mannWhitneyDistribution(m, n), u, alternative),
      nullMean,
      nullSd,
      rankSumX,
      ranks: all,
      exact: true,
    };
  }
  const z = (u - nullMean) / nullSd;
  return {
    statistic: u,
    pValue: tailP(standard.cdf(z), 1 - standard.cdf(z), alternative),
    nullMean,
    nullSd,
    rankSumX,
    ranks: all,
    exact: false,
  };
}

export interface ChiSquareRankResult {
  statistic: number;
  pValue: number;
  degrees: number;
  rankSums: number[];
}

/** Kruskal-Wallis H with the usual tie correction; H is compared with chi-square(k - 1). */
export function kruskalWallis(groups: readonly (readonly number[])[]): ChiSquareRankResult {
  const all = groups.flat();
  const N = all.length;
  const r = ranks(all);
  const rankSums: number[] = [];
  let offset = 0;
  let total = 0;
  for (const g of groups) {
    const s = r.slice(offset, offset + g.length).reduce((a, b) => a + b, 0);
    rankSums.push(s);
    total += (s * s) / g.length;
    offset += g.length;
  }
  const raw = (12 / (N * (N + 1))) * total - 3 * (N + 1);
  const tieCounts = new Map<number, number>();
  for (const v of all) tieCounts.set(v, (tieCounts.get(v) ?? 0) + 1);
  const tieTerm = [...tieCounts.values()].reduce((s, t) => s + t ** 3 - t, 0);
  const statistic = raw / (1 - tieTerm / (N ** 3 - N));
  const degrees = groups.length - 1;
  return { statistic, pValue: 1 - chiSquare(degrees).cdf(statistic), degrees, rankSums };
}

/**
 * Friedman test for b blocks (rows) and k treatments (columns); values are
 * ranked within each block. Without ties Q = 12/(bk(k+1)) sum R_j^2 - 3b(k+1).
 */
export function friedman(
  table: readonly (readonly number[])[],
): ChiSquareRankResult & { withinRanks: number[][] } {
  const b = table.length;
  const k = table[0]?.length ?? 0;
  const withinRanks = table.map((row) => ranks(row));
  const rankSums = Array.from({ length: k }, (_, j) =>
    withinRanks.reduce((s, row) => s + (row[j] ?? 0), 0),
  );
  const statistic =
    (12 / (b * k * (k + 1))) * rankSums.reduce((s, r) => s + r * r, 0) - 3 * b * (k + 1);
  const degrees = k - 1;
  return {
    statistic,
    pValue: 1 - chiSquare(degrees).cdf(statistic),
    degrees,
    rankSums,
    withinRanks,
  };
}

/** Number of runs (maximal blocks of equal symbols) in a two-symbol sequence. */
export function countRuns(sequence: readonly boolean[]): number {
  let runs = sequence.length ? 1 : 0;
  for (let i = 1; i < sequence.length; i += 1) if (sequence[i] !== sequence[i - 1]) runs += 1;
  return runs;
}

/** Exact null distribution of the number of runs R with n1 and n2 symbols: P(R = r), r = 0..n1+n2. */
export function runsDistribution(n1: number, n2: number): number[] {
  const N = n1 + n2;
  const logC = (a: number, b: number): number => {
    if (b < 0 || b > a) return -Infinity;
    let s = 0;
    for (let i = 1; i <= b; i += 1) s += Math.log(a - b + i) - Math.log(i);
    return s;
  };
  const total = logC(N, n1);
  const result = new Array<number>(N + 1).fill(0);
  for (let r = 2; r <= N; r += 1) {
    let count: number;
    if (r % 2 === 0) {
      const k = r / 2;
      count = 2 * Math.exp(logC(n1 - 1, k - 1) + logC(n2 - 1, k - 1) - total);
    } else {
      const k = (r - 1) / 2;
      count =
        Math.exp(logC(n1 - 1, k) + logC(n2 - 1, k - 1) - total) +
        Math.exp(logC(n1 - 1, k - 1) + logC(n2 - 1, k) - total);
    }
    result[r] = Number.isFinite(count) ? count : 0;
  }
  return result;
}

/** Wald-Wolfowitz runs test for randomness of a two-symbol sequence. */
export function runsTest(
  sequence: readonly boolean[],
  alternative: Alternative = 'dos-colas',
): RankTestResult & { n1: number; n2: number; exact: boolean } {
  const n1 = sequence.filter(Boolean).length;
  const n2 = sequence.length - n1;
  const N = n1 + n2;
  const r = countRuns(sequence);
  const nullMean = (2 * n1 * n2) / N + 1;
  const nullSd = Math.sqrt((2 * n1 * n2 * (2 * n1 * n2 - N)) / (N * N * (N - 1)));
  if (N <= 60 && n1 > 0 && n2 > 0) {
    return {
      statistic: r,
      pValue: exactPValue(runsDistribution(n1, n2), r, alternative),
      nullMean,
      nullSd,
      n1,
      n2,
      exact: true,
    };
  }
  const z = (r - nullMean) / nullSd;
  return {
    statistic: r,
    pValue: tailP(standard.cdf(z), 1 - standard.cdf(z), alternative),
    nullMean,
    nullSd,
    n1,
    n2,
    exact: false,
  };
}

/** Walsh averages (x_i + x_j)/2 for i <= j. */
export function walshAverages(x: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < x.length; i += 1) {
    for (let j = i; j < x.length; j += 1) out.push(((x[i] as number) + (x[j] as number)) / 2);
  }
  return out;
}

/** One-sample Hodges-Lehmann estimator: median of the Walsh averages. */
export function hodgesLehmannOne(x: readonly number[]): number {
  return median(walshAverages(x));
}

/** All pairwise differences y_j - x_i. */
export function pairwiseDifferences(x: readonly number[], y: readonly number[]): number[] {
  const out: number[] = [];
  for (const a of x) for (const b of y) out.push(b - a);
  return out;
}

/** Two-sample Hodges-Lehmann shift estimator: median of the differences y_j - x_i. */
export function hodgesLehmannTwo(x: readonly number[], y: readonly number[]): number {
  return median(pairwiseDifferences(x, y));
}

/** U-statistic of order 2: average of the symmetric kernel h over all unordered pairs. */
export function uStatistic2(x: readonly number[], h: (a: number, b: number) => number): number {
  let total = 0;
  let count = 0;
  for (let i = 0; i < x.length; i += 1) {
    for (let j = i + 1; j < x.length; j += 1) {
      total += h(x[i] as number, x[j] as number);
      count += 1;
    }
  }
  return count ? total / count : NaN;
}

/** Nadaraya-Watson kernel regression estimate at x. */
export function nadarayaWatson(
  xs: readonly number[],
  ys: readonly number[],
  x: number,
  bandwidth: number,
  kernel: Kernel = 'gaussian',
): number {
  let num = 0;
  let den = 0;
  xs.forEach((xi, i) => {
    const w = kernelValue(kernel, (x - xi) / bandwidth);
    num += w * (ys[i] as number);
    den += w;
  });
  return den > 0 ? num / den : NaN;
}

/** Normalized weights w_i(x) of Nadaraya-Watson at x (they add up to 1). */
export function nadarayaWatsonWeights(
  xs: readonly number[],
  x: number,
  bandwidth: number,
  kernel: Kernel = 'gaussian',
): number[] {
  const raw = xs.map((xi) => kernelValue(kernel, (x - xi) / bandwidth));
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => (total > 0 ? w / total : 0));
}

/** Integrated squared error of a density estimate against the true density on a grid. */
export function integratedSquaredError(
  estimate: (x: number) => number,
  truth: (x: number) => number,
  lo: number,
  hi: number,
  points = 400,
): number {
  const h = (hi - lo) / points;
  let s = 0;
  for (let i = 0; i < points; i += 1) {
    const x = lo + (i + 0.5) * h;
    s += (estimate(x) - truth(x)) ** 2 * h;
  }
  return s;
}
