import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { stationaryDistribution } from '../../../src/lib/stochastic/markov.ts';
import {
  coupleChains,
  detailedBalanceFlows,
  distributionPath,
  isReversible,
  lazyChain,
  matrixPower,
  mixingTime,
  pairDistances,
  reversedChain,
  secondEigenvalueModulus,
  worstCaseDistances,
} from '../../../src/lib/stochastic/markovMixing.ts';

const A = 0.1;
const B = 0.2;
const TWO = [
  [1 - A, A],
  [B, 1 - B],
];
const PI_TWO = [B / (A + B), A / (A + B)];
const LAMBDA = 1 - A - B;

const CYCLE3 = [
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 0],
];

/** Chain on a triangle that turns clockwise more often than counterclockwise. */
const CIRCULATION = [
  [0, 0.8, 0.2],
  [0.2, 0, 0.8],
  [0.8, 0.2, 0],
];

describe('Markov chain powers and mixing', () => {
  it('raises the matrix to a power with the closed form of a two-state chain', () => {
    for (const n of [0, 1, 5, 17]) {
      const power = matrixPower(TWO, n);
      expect(power[0]?.[0]).toBeCloseTo(B / (A + B) + (A / (A + B)) * LAMBDA ** n, 12);
      expect(power[1]?.[0]).toBeCloseTo(B / (A + B) - (B / (A + B)) * LAMBDA ** n, 12);
    }
  });

  it('propagates a distribution step by step', () => {
    const path = distributionPath([1, 0], TWO, 3);
    expect(path).toHaveLength(4);
    expect(path[1]).toEqual([0.9, 0.1]);
    expect(path[3]?.[0]).toBeCloseTo(matrixPower(TWO, 3)[0]?.[0] ?? 0, 12);
  });

  it('computes the worst-case distance and the mixing time', () => {
    const distances = worstCaseDistances(TWO, PI_TWO, 10);
    distances.forEach((d, n) => {
      expect(d).toBeCloseTo((Math.max(A, B) / (A + B)) * LAMBDA ** n, 12);
    });
    // (2/3) 0.7^n <= 1/4 first holds at n = 3.
    expect(mixingTime(TWO, PI_TWO)).toBe(3);
    expect(mixingTime(CYCLE3, [1 / 3, 1 / 3, 1 / 3], 0.25, 50)).toBeNull();
  });

  it('estimates the second largest eigenvalue modulus', () => {
    expect(secondEigenvalueModulus(TWO, PI_TWO)).toBeCloseTo(LAMBDA, 6);
    expect(secondEigenvalueModulus(CYCLE3, [1 / 3, 1 / 3, 1 / 3])).toBeCloseTo(1, 6);
    // The lazy 3-cycle has complex eigenvalues 1/2 + e^(2 pi i/3)/2 of modulus 1/2.
    expect(secondEigenvalueModulus(lazyChain(CYCLE3), [1 / 3, 1 / 3, 1 / 3])).toBeCloseTo(0.5, 6);
  });

  it('checks detailed balance', () => {
    const birthDeath = [
      [0.5, 0.5, 0],
      [0.25, 0.5, 0.25],
      [0, 0.5, 0.5],
    ];
    const pi = stationaryDistribution(birthDeath);
    expect(pi[0]).toBeCloseTo(0.25, 12);
    expect(pi[1]).toBeCloseTo(0.5, 12);
    expect(isReversible(birthDeath, pi)).toBe(true);
    const uniform = [1 / 3, 1 / 3, 1 / 3];
    expect(isReversible(CIRCULATION, uniform)).toBe(false);
    const flows = detailedBalanceFlows(CIRCULATION, uniform);
    expect(flows).toHaveLength(3);
    expect(flows[0]?.forward).toBeCloseTo(0.8 / 3, 12);
    expect(flows[0]?.backward).toBeCloseTo(0.2 / 3, 12);
    // Reversing time turns the circulation around.
    expect(reversedChain(CIRCULATION, uniform)[0]?.[1]).toBeCloseTo(0.2, 12);
  });

  it('couples two copies and bounds their distance', () => {
    const lazy = lazyChain(CYCLE3);
    const random = new Random(7);
    const run = coupleChains(lazy, 0, 2, random, 1000);
    expect(run.time).not.toBeNull();
    expect(run.first[run.first.length - 1]).toBe(run.second[run.second.length - 1]);
    expect(run.first).toHaveLength((run.time ?? 0) + 1);
    // Coupling inequality: TV(n) <= P(T > n), checked against many runs.
    const runs = 4000;
    const times = Array.from(
      { length: runs },
      () => coupleChains(lazy, 0, 2, random, 1000).time ?? 1000,
    );
    const distances = pairDistances(lazy, 0, 2, 6);
    distances.forEach((d, n) => {
      const tail = times.filter((t) => t > n).length / runs;
      expect(d).toBeLessThanOrEqual(tail + 0.03);
    });
    expect(pairDistances(lazy, 1, 1, 3)).toEqual([0, 0, 0, 0]);
  });
});
