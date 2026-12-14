import { describe, expect, it } from 'vitest';
import {
  countRuns,
  friedman,
  hodgesLehmannOne,
  hodgesLehmannTwo,
  kruskalWallis,
  mannWhitney,
  mannWhitneyDistribution,
  nadarayaWatson,
  nadarayaWatsonWeights,
  runsDistribution,
  runsTest,
  signedRankDistribution,
  signTest,
  uStatistic2,
  walshAverages,
  wilcoxonSignedRank,
} from '../../../src/lib/inference/nonparametric.ts';
import { variance } from '../../../src/lib/stats/index.ts';

describe('exact null distributions', () => {
  it('signed-rank sum for n = 3', () => {
    const d = signedRankDistribution(3).map((p) => p * 8);
    expect(d).toEqual([1, 1, 1, 2, 1, 1, 1]);
  });

  it('Mann-Whitney U for m = n = 2', () => {
    const d = mannWhitneyDistribution(2, 2).map((p) => p * 6);
    d.forEach((v, i) => expect(v).toBeCloseTo([1, 1, 2, 1, 1][i] as number, 12));
  });

  it('Mann-Whitney U has mean mn/2 and variance mn(m+n+1)/12', () => {
    const d = mannWhitneyDistribution(4, 6);
    const mean = d.reduce((s, p, u) => s + p * u, 0);
    const second = d.reduce((s, p, u) => s + p * u * u, 0);
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(mean).toBeCloseTo(12, 10);
    expect(second - mean * mean).toBeCloseTo((24 * 11) / 12, 10);
  });

  it('runs with two symbols of each kind', () => {
    const d = runsDistribution(2, 2);
    expect(d[2]).toBeCloseTo(1 / 3, 12);
    expect(d[3]).toBeCloseTo(1 / 3, 12);
    expect(d[4]).toBeCloseTo(1 / 3, 12);
    const big = runsDistribution(7, 9);
    expect(big.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    const mean = big.reduce((s, p, r) => s + p * r, 0);
    expect(mean).toBeCloseTo((2 * 7 * 9) / 16 + 1, 10);
  });
});

describe('rank tests', () => {
  it('sign test counts positive differences', () => {
    const r = signTest([1, 2, 3, -1, 4, 0]);
    expect(r.statistic).toBe(4);
    expect(r.n).toBe(5);
    expect(r.pValue).toBeCloseTo(0.375, 12);
  });

  it('Wilcoxon signed rank with all differences positive', () => {
    const r = wilcoxonSignedRank([1.2, 2.5, 0.4, 3.1, 1.9]);
    expect(r.statistic).toBe(15);
    expect(r.exact).toBe(true);
    expect(r.pValue).toBeCloseTo(0.0625, 12);
  });

  it('Mann-Whitney with separated samples', () => {
    const r = mannWhitney([1, 2], [3, 4]);
    expect(r.statistic).toBe(0);
    expect(r.rankSumX).toBe(3);
    expect(r.pValue).toBeCloseTo(1 / 3, 12);
  });

  it('Kruskal-Wallis without ties', () => {
    const r = kruskalWallis([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    expect(r.rankSums).toEqual([6, 15]);
    expect(r.statistic).toBeCloseTo((12 / 42) * 87 - 21, 10);
    expect(r.degrees).toBe(1);
  });

  it('Friedman with identical orderings in every block', () => {
    const r = friedman([
      [1, 2, 3],
      [10, 20, 30],
      [5, 6, 7],
      [0, 1, 2],
    ]);
    expect(r.rankSums).toEqual([4, 8, 12]);
    expect(r.statistic).toBeCloseTo(8, 10);
    expect(r.pValue).toBeCloseTo(Math.exp(-4), 8);
  });

  it('runs test', () => {
    const seq = [true, true, false, false, true, false, true, true, false, false];
    expect(countRuns(seq)).toBe(6);
    const r = runsTest(seq);
    expect(r.nullMean).toBeCloseTo(6, 12);
    expect(r.pValue).toBeGreaterThan(0.5);
  });
});

describe('Hodges-Lehmann and U-statistics', () => {
  it('Walsh averages and the one-sample estimator', () => {
    expect(walshAverages([1, 2, 9])).toEqual([1, 1.5, 5, 2, 5.5, 9]);
    expect(hodgesLehmannOne([1, 2, 9])).toBeCloseTo(3.5, 12);
  });

  it('two-sample shift', () => {
    expect(hodgesLehmannTwo([1, 2, 3], [11, 12, 13])).toBe(10);
  });

  it('the U-statistic with h = (a - b)^2 / 2 is the sample variance', () => {
    const x = [2, 4, 4, 5, 7, 9];
    expect(uStatistic2(x, (a, b) => (a - b) ** 2 / 2)).toBeCloseTo(variance(x), 12);
  });
});

describe('Nadaraya-Watson', () => {
  it('reduces to a local average with the uniform kernel', () => {
    const xs = [0, 1, 2, 3, 4];
    const ys = [0, 10, 20, 30, 40];
    expect(nadarayaWatson(xs, ys, 2, 1.5, 'uniform')).toBeCloseTo(20, 12);
    expect(nadarayaWatson(xs, ys, 0, 1.5, 'uniform')).toBeCloseTo(5, 12);
    const w = nadarayaWatsonWeights(xs, 2, 1, 'gaussian');
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
});
