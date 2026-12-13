import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  distributionAfter,
  stationaryDistribution,
  stepDistribution,
} from '../../../src/lib/stochastic/markov.ts';
import {
  ehrenfestMatrix,
  ehrenfestMean,
  ehrenfestReturnTime,
  ehrenfestStationary,
  expandSecondOrder,
  googleMatrix,
  pagerank,
  pagerankIterates,
  reflectedWalkReturnProbability,
  reflectedWalkReturnTime,
  reflectedWalkStationary,
  reflectedWalkStep,
  surferStep,
  wrightFisherDiffusionTime,
  wrightFisherFixationTimes,
  wrightFisherHeterozygosity,
  wrightFisherMatrix,
} from '../../../src/lib/stochastic/markovModels.ts';
import { absorptionAnalysis } from '../../../src/lib/stochastic/markovStructure.ts';

const LINKS = [[1, 2], [2], [0], []];

describe('PageRank', () => {
  it('builds a stochastic Google matrix with uniform rows for dangling pages', () => {
    const g = googleMatrix(LINKS, 0.85);
    g.forEach((row) => expect(row.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12));
    expect(g[3]).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(g[0]?.[1]).toBeCloseTo(0.85 / 2 + 0.15 / 4, 12);
  });

  it('converges to the stationary distribution of the Google matrix', () => {
    const { rank } = pagerank(LINKS, 0.85);
    const exact = stationaryDistribution(googleMatrix(LINKS, 0.85));
    rank.forEach((value, i) => expect(value).toBeCloseTo(exact[i] ?? 0, 9));
    expect(rank.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    const iterates = pagerankIterates(LINKS, 0.85, 60);
    expect(iterates).toHaveLength(61);
    expect(iterates[60]?.[2]).toBeCloseTo(rank[2] ?? 0, 4);
  });

  it('gives equal rank to the pages of a symmetric cycle', () => {
    const { rank } = pagerank([[1], [2], [0]], 0.85);
    rank.forEach((value) => expect(value).toBeCloseTo(1 / 3, 12));
  });

  it('moves the surfer only along links unless it jumps', () => {
    const random = new Random(3);
    for (let i = 0; i < 200; i += 1) {
      const move = surferStep(LINKS, 0, 0.85, random);
      if (!move.jumped) expect([1, 2]).toContain(move.page);
      expect(surferStep(LINKS, 3, 0.85, random).jumped).toBe(true);
    }
  });
});

describe('Ehrenfest urns', () => {
  it('has the binomial stationary law and Kac return times', () => {
    const balls = 6;
    const pi = ehrenfestStationary(balls);
    expect(pi[3]).toBeCloseTo(20 / 64, 12);
    const next = stepDistribution(pi, ehrenfestMatrix(balls));
    next.forEach((value, k) => expect(value).toBeCloseTo(pi[k] ?? 0, 12));
    expect(ehrenfestReturnTime(4, 2)).toBeCloseTo(16 / 6, 10);
    expect(ehrenfestReturnTime(10, 0)).toBeCloseTo(1024, 8);
  });

  it('relaxes its mean geometrically toward N / 2', () => {
    const balls = 10;
    const start = Array.from({ length: balls + 1 }, (_, k) => (k === balls ? 1 : 0));
    const after = distributionAfter(start, ehrenfestMatrix(balls), 7);
    const mean = after.reduce((s, p, k) => s + p * k, 0);
    expect(mean).toBeCloseTo(ehrenfestMean(balls, balls, 7), 10);
  });
});

describe('Wright-Fisher', () => {
  it('has binomial rows and fixation probability equal to the initial frequency', () => {
    const copies = 8;
    const p = wrightFisherMatrix(copies);
    p.forEach((row) => expect(row.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12));
    const analysis = absorptionAnalysis(p);
    analysis?.transient.forEach((state, index) => {
      expect(analysis.b[index]?.[1]).toBeCloseTo(state / copies, 10);
    });
  });

  it('computes exact fixation times close to the diffusion approximation', () => {
    expect(wrightFisherFixationTimes(2)[1]).toBeCloseTo(2, 12);
    const copies = 60;
    const exact = wrightFisherFixationTimes(copies)[30] ?? 0;
    const approx = wrightFisherDiffusionTime(copies, 0.5);
    expect(Math.abs(exact - approx) / approx).toBeLessThan(0.03);
  });

  it('loses heterozygosity by the factor 1 - 1/N per generation', () => {
    const copies = 10;
    const start = Array.from({ length: copies + 1 }, (_, k) => (k === 3 ? 1 : 0));
    const after = distributionAfter(start, wrightFisherMatrix(copies), 5);
    const h = after.reduce((s, prob, k) => s + prob * 2 * (k / copies) * (1 - k / copies), 0);
    expect(h).toBeCloseTo(wrightFisherHeterozygosity(copies, 0.3, 5), 12);
  });
});

describe('Reflected random walk', () => {
  it('matches the truncated chain for the positive recurrent case', () => {
    const up = 0.3;
    const states = 60;
    const matrix = Array.from({ length: states }, (_, i) =>
      Array.from({ length: states }, (_, j) => {
        if (i === 0) return j === 0 ? 1 - up : j === 1 ? up : 0;
        if (i === states - 1) return j === i - 1 ? 1 - up : j === i ? up : 0;
        return j === i + 1 ? up : j === i - 1 ? 1 - up : 0;
      }),
    );
    const pi = stationaryDistribution(matrix);
    expect(1 / (pi[0] ?? 1)).toBeCloseTo(reflectedWalkReturnTime(up), 8);
    expect(reflectedWalkReturnTime(up)).toBeCloseTo(1.75, 12);
    expect(reflectedWalkStationary(up, 5)[0]).toBeCloseTo(1 - 3 / 7, 12);
    expect(reflectedWalkReturnTime(0.5)).toBe(Infinity);
  });

  it('returns with certainty only when p is at most 1/2', () => {
    expect(reflectedWalkReturnProbability(0.4)).toBe(1);
    expect(reflectedWalkReturnProbability(0.5)).toBe(1);
    expect(reflectedWalkReturnProbability(0.6)).toBeCloseTo(0.8, 12);
  });

  it('never goes below zero', () => {
    const random = new Random(1);
    let x = 0;
    for (let i = 0; i < 500; i += 1) {
      x = reflectedWalkStep(x, 0.2, random);
      expect(x).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Second-order chains', () => {
  it('expands a second-order kernel into a first-order chain on pairs', () => {
    const kernel = [
      [
        [0.9, 0.1],
        [0.4, 0.6],
      ],
      [
        [0.7, 0.3],
        [0.2, 0.8],
      ],
    ];
    const { pairs, transition } = expandSecondOrder(kernel);
    expect(pairs).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
    transition.forEach((row) => expect(row.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12));
    // (0, 1) moves to (1, 0) with kernel[0][1][0] and to (1, 1) with kernel[0][1][1].
    expect(transition[1]).toEqual([0, 0, 0.4, 0.6]);
    expect(transition[2]).toEqual([0.7, 0.3, 0, 0]);
  });
});
