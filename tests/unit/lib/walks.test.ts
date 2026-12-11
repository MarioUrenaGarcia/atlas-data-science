import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { ruinWinProbability } from '../../../src/lib/probability/puzzles.ts';
import {
  absorbingDistribution,
  adjacencyFromEdges,
  arcsineCdf,
  discreteArcsinePmf,
  eventualHitProbability,
  firstHittingIndex,
  firstPassageCdf,
  firstPassageProbability,
  firstReturnProbability1D,
  graphStationary,
  graphTransitionMatrix,
  graphWalkStep,
  lastZero,
  latticeReturnProbabilities,
  maxAtLeastProbability,
  pathMaximum,
  reflectAfterHitting,
  returnByTime,
  returnProbability1D,
  expectedRuinDuration,
  ruinDurationPmf,
  ruinProbability,
  simulateWalk,
  timePositive,
  walkFromSteps,
  walkMean,
  walkPmf,
  walkProbability,
  walkVariance,
} from '../../../src/lib/stochastic/walks.ts';
import { stepDistribution } from '../../../src/lib/stochastic/markov.ts';

/** All 2^n paths of n steps, by brute force. */
function allPaths(n: number): Int32Array[] {
  return Array.from({ length: 2 ** n }, (_, code) =>
    walkFromSteps(Array.from({ length: n }, (_, i) => ((code >> i) & 1 ? 1 : -1))),
  );
}

describe('distribution of the position', () => {
  it('matches the binomial formula', () => {
    expect(walkProbability(4, 0)).toBeCloseTo(6 / 16, 12);
    expect(walkProbability(4, 2)).toBeCloseTo(4 / 16, 12);
    expect(walkProbability(4, 1)).toBe(0);
    expect(walkProbability(3, 3, 0.7)).toBeCloseTo(0.343, 12);
  });

  it('sums to one with the right moments', () => {
    const pmf = walkPmf(30, 0.6);
    const total = pmf.reduce((sum, { probability }) => sum + probability, 0);
    const mean = pmf.reduce((sum, { k, probability }) => sum + k * probability, 0);
    const second = pmf.reduce((sum, { k, probability }) => sum + k * k * probability, 0);
    expect(total).toBeCloseTo(1, 12);
    expect(mean).toBeCloseTo(walkMean(30, 0.6), 10);
    expect(second - mean * mean).toBeCloseTo(walkVariance(30, 0.6), 9);
    expect(walkMean(100, 0.55)).toBeCloseTo(10, 12);
    expect(walkVariance(100, 0.5)).toBe(100);
  });

  it('simulations have the expected mean and variance', () => {
    const random = new Random(7);
    const ends = Array.from({ length: 20000 }, () => simulateWalk(50, 0.6, random)[50] ?? 0);
    const m = ends.reduce((a, b) => a + b, 0) / ends.length;
    const v = ends.reduce((a, b) => a + (b - m) ** 2, 0) / (ends.length - 1);
    expect(Math.abs(m - 10)).toBeLessThan(0.15);
    expect(Math.abs(v - 48) / 48).toBeLessThan(0.04);
  });
});

describe('reflection principle', () => {
  it('reflects the tail after the first visit', () => {
    const path = walkFromSteps([1, 1, -1, 1, 1, -1]);
    expect(firstHittingIndex(path, 2)).toBe(2);
    expect(Array.from(reflectAfterHitting(path, 2))).toEqual([0, 1, 2, 3, 2, 1, 2]);
    expect(Array.from(reflectAfterHitting(path, 5))).toEqual(Array.from(path));
  });

  it('agrees with an exhaustive count of the maximum', () => {
    for (const n of [6, 9, 12]) {
      const paths = allPaths(n);
      for (const a of [1, 2, 3, 4]) {
        const share = paths.filter((path) => pathMaximum(path) >= a).length / paths.length;
        expect(maxAtLeastProbability(n, a)).toBeCloseTo(share, 12);
      }
    }
  });

  it('pairs paths that touch a and end at b with paths that end at 2a - b', () => {
    const n = 10;
    const a = 2;
    const paths = allPaths(n);
    for (const b of [-4, -2, 0]) {
      const touching = paths.filter((p) => pathMaximum(p) >= a && p[n] === b).length;
      const mirrored = paths.filter((p) => p[n] === 2 * a - b).length;
      expect(touching).toBe(mirrored);
    }
  });
});

describe('returns to the origin', () => {
  it('has the classical one-dimensional values', () => {
    expect(returnProbability1D(1)).toBeCloseTo(0.5, 12);
    expect(returnProbability1D(2)).toBeCloseTo(0.375, 12);
    expect(firstReturnProbability1D(1)).toBeCloseTo(0.5, 12);
    expect(firstReturnProbability1D(2)).toBeCloseTo(0.125, 12);
    const byTime = returnByTime(1, 4);
    expect(byTime[2]).toBeCloseTo(0.5, 12);
    expect(byTime[4]).toBeCloseTo(0.625, 12);
    // P(no return by 2m) = u_{2m}.
    const long = returnByTime(1, 200);
    expect(1 - (long[200] ?? 0)).toBeCloseTo(returnProbability1D(100), 10);
  });

  it('has the lattice return probabilities at small times', () => {
    expect(latticeReturnProbabilities(2, 2)[2]).toBeCloseTo(0.25, 12);
    expect(latticeReturnProbabilities(3, 2)[2]).toBeCloseTo(1 / 6, 12);
    // 3D: closed walks of length 4 on Z^3 are 90 out of 6^4.
    expect(latticeReturnProbabilities(3, 4)[4]).toBeCloseTo(90 / 1296, 12);
    expect(latticeReturnProbabilities(2, 4)[4]).toBeCloseTo(36 / 256, 12);
  });

  it('approaches Pólya limits', () => {
    const three = returnByTime(3, 4000);
    const value = three[4000] ?? 0;
    expect(value).toBeLessThan(0.3406);
    expect(value).toBeGreaterThan(0.33);
    const two = returnByTime(2, 4000);
    // Recurrent but slowly: about 1 - pi / log(n) for large n.
    expect(two[4000] ?? 0).toBeGreaterThan(0.6);
    expect(two[4000] ?? 0).toBeLessThan(1);
  });
});

describe('first passage', () => {
  it('matches the hitting time theorem', () => {
    expect(firstPassageProbability(1, 1)).toBeCloseTo(0.5, 12);
    expect(firstPassageProbability(1, 3)).toBeCloseTo(0.125, 12);
    expect(firstPassageProbability(2, 2)).toBeCloseTo(0.25, 12);
    expect(firstPassageProbability(2, 3)).toBe(0);
    expect(firstPassageProbability(2, 4)).toBeCloseTo(0.125, 12);
  });

  it('agrees with an exhaustive count', () => {
    const n = 12;
    const paths = allPaths(n);
    for (const a of [1, 3]) {
      for (const m of [a, a + 2, a + 4]) {
        const share =
          paths.filter((path) => firstHittingIndex(path, a) === m).length / paths.length;
        expect(firstPassageProbability(a, m)).toBeCloseTo(share, 12);
      }
    }
  });

  it('has a heavy tail and the right eventual probability', () => {
    // P(T_1 > 2m) = u_{2m}, which decays like 1 / sqrt(pi m).
    expect(1 - firstPassageCdf(1, 200)).toBeCloseTo(returnProbability1D(100), 10);
    expect(eventualHitProbability(3, 0.4)).toBeCloseTo((0.4 / 0.6) ** 3, 12);
    expect(eventualHitProbability(3, 0.6)).toBe(1);
    expect(firstPassageCdf(2, 3000, 0.4)).toBeCloseTo((0.4 / 0.6) ** 2, 6);
  });
});

describe('arcsine law', () => {
  it('discrete pmf sums to one and matches exhaustive counts', () => {
    const pmf = discreteArcsinePmf(5);
    expect(pmf.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const paths = allPaths(10);
    for (let k = 0; k <= 5; k += 1) {
      const positive = paths.filter((p) => timePositive(p) === 2 * k).length / paths.length;
      const last = paths.filter((p) => lastZero(p) === 2 * k).length / paths.length;
      expect(positive).toBeCloseTo(pmf[k] ?? 0, 12);
      expect(last).toBeCloseTo(pmf[k] ?? 0, 12);
    }
  });

  it('continuous distribution function', () => {
    expect(arcsineCdf(0.5)).toBeCloseTo(0.5, 12);
    expect(arcsineCdf(0.1)).toBeCloseTo(0.2048, 4);
    expect(arcsineCdf(0.9) - arcsineCdf(0.1)).toBeCloseTo(0.5903, 4);
  });
});

describe("gambler's ruin as a process", () => {
  it('absorbs the right mass at each barrier', () => {
    const final = absorbingDistribution(3, 10, 0.45, 4000);
    expect(final[10]).toBeCloseTo(ruinWinProbability(3, 10, 0.45), 9);
    expect(final[0]).toBeCloseTo(ruinProbability(3, 10, 0.45), 9);
    expect(ruinProbability(5, 10, 0.5)).toBeCloseTo(0.5, 12);
  });

  it('duration pmf has the expected mean', () => {
    const pmf = ruinDurationPmf(4, 10, 0.5, 5000);
    const total = pmf.reduce((a, b) => a + b, 0);
    const mean = pmf.reduce((sum, value, n) => sum + n * value, 0);
    expect(total).toBeCloseTo(1, 9);
    expect(mean).toBeCloseTo(24, 6);
    expect(pmf[4]).toBeCloseTo(1 / 16, 12);
  });
});

describe('walks on graphs', () => {
  const adjacency = adjacencyFromEdges(4, [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
  ]);

  it('stationary law is proportional to the degree', () => {
    const pi = graphStationary(adjacency);
    expect(pi).toEqual([3 / 8, 2 / 8, 2 / 8, 1 / 8]);
    const next = stepDistribution(pi, graphTransitionMatrix(adjacency));
    next.forEach((value, i) => expect(value).toBeCloseTo(pi[i] ?? 0, 12));
  });

  it('long-run visit frequencies approach the degrees', () => {
    const random = new Random(3);
    const visits = [0, 0, 0, 0];
    let vertex = 0;
    for (let i = 0; i < 80000; i += 1) {
      vertex = graphWalkStep(adjacency, vertex, random);
      visits[vertex] = (visits[vertex] ?? 0) + 1;
    }
    expect((visits[0] ?? 0) / 80000).toBeCloseTo(0.375, 2);
    expect((visits[3] ?? 0) / 80000).toBeCloseTo(0.125, 2);
  });
});

describe('expectedRuinDuration', () => {
  it('matches k (N - k) for a fair game and the absorbing distribution otherwise', () => {
    expect(expectedRuinDuration(3, 10, 0.5)).toBeCloseTo(21, 10);
    const pmf = ruinDurationPmf(4, 10, 0.45, 4000);
    const mean = pmf.reduce((total, value, n) => total + n * value, 0);
    expect(expectedRuinDuration(4, 10, 0.45)).toBeCloseTo(mean, 6);
  });
});
