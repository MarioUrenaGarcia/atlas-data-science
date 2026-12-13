import { describe, expect, it } from 'vitest';
import {
  absorbingStates,
  absorptionAnalysis,
  communicationClasses,
  isIrreducible,
  reachability,
  recurrenceSummary,
  returnLengths,
  shortestPathLengths,
  statePeriod,
} from '../../../src/lib/stochastic/markovStructure.ts';

const CYCLE3 = [
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 0],
];

/** Fair gambler's ruin on 0..4: the ends absorb. */
const RUIN = [
  [1, 0, 0, 0, 0],
  [0.5, 0, 0.5, 0, 0],
  [0, 0.5, 0, 0.5, 0],
  [0, 0, 0.5, 0, 0.5],
  [0, 0, 0, 0, 1],
];

describe('Markov chain structure', () => {
  it('computes shortest path and return lengths', () => {
    const lengths = shortestPathLengths(CYCLE3);
    expect(lengths[0]).toEqual([3, 1, 2]);
    expect(lengths[2]).toEqual([1, 2, 3]);
    const unreachable = shortestPathLengths([
      [1, 0],
      [0.5, 0.5],
    ]);
    expect(unreachable[0]?.[1]).toBe(Infinity);
    expect(unreachable[1]?.[0]).toBe(1);
  });

  it('builds the reachability relation including each state itself', () => {
    const reach = reachability(RUIN);
    expect(reach[0]).toEqual([true, false, false, false, false]);
    expect(reach[2]).toEqual([true, true, true, true, true]);
  });

  it('partitions states into communication classes and marks closed ones', () => {
    const { classes, classOf, closed } = communicationClasses(RUIN);
    expect(classes).toEqual([[0], [1, 2, 3], [4]]);
    expect(classOf).toEqual([0, 1, 1, 1, 2]);
    expect(closed).toEqual([true, false, true]);
    expect(isIrreducible(RUIN)).toBe(false);
    expect(isIrreducible(CYCLE3)).toBe(true);
  });

  it('finds the period as the gcd of return lengths', () => {
    expect(statePeriod(CYCLE3, 0)).toBe(3);
    // Cycles of lengths 2 and 4 through state 0 give period 2.
    const even = [
      [0, 1, 0, 0],
      [0.5, 0, 0.5, 0],
      [0, 0, 0, 1],
      [1, 0, 0, 0],
    ];
    expect(statePeriod(even, 0)).toBe(2);
    expect(statePeriod(even, 2)).toBe(2);
    // Cycles of lengths 3 and 4 give period 1.
    const mixed = [
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0.5, 0, 0, 0.5],
      [1, 0, 0, 0],
    ];
    expect(statePeriod(mixed, 1)).toBe(1);
    expect(statePeriod(RUIN, 0)).toBe(1);
    expect(statePeriod(RUIN, 2)).toBe(2);
    expect(
      statePeriod(
        [
          [0, 1],
          [0, 1],
        ],
        0,
      ),
    ).toBe(0);
    expect(returnLengths(even, 0, 8)).toEqual([2, 4, 6, 8]);
    expect(returnLengths(mixed, 0, 8)).toEqual([3, 4, 6, 7, 8]);
  });

  it('solves the gambler ruin as an absorbing chain', () => {
    expect(absorbingStates(RUIN)).toEqual([0, 4]);
    const analysis = absorptionAnalysis(RUIN);
    expect(analysis).not.toBeNull();
    if (!analysis) return;
    expect(analysis.transient).toEqual([1, 2, 3]);
    // Fair ruin: absorption at 4 from i has probability i / 4 and takes i (4 - i) steps on average.
    analysis.transient.forEach((state, index) => {
      expect(analysis.b[index]?.[1]).toBeCloseTo(state / 4, 12);
      expect(analysis.b[index]?.[0]).toBeCloseTo(1 - state / 4, 12);
      expect(analysis.t[index]).toBeCloseTo(state * (4 - state), 12);
    });
    // Expected visits from 2 to 2 in the fair ruin on 0..4: N_22 = 2.
    expect(analysis.n[1]?.[1]).toBeCloseTo(2, 12);
    expect(analysis.n[0]?.[0]).toBeCloseTo(1.5, 12);
  });

  it('returns the variance of the absorption time', () => {
    // One transient state that stays with probability 1/2: T is geometric with mean 2 and variance 2.
    const analysis = absorptionAnalysis([
      [0.5, 0.5],
      [0, 1],
    ]);
    expect(analysis?.t[0]).toBeCloseTo(2, 12);
    expect(analysis?.tVariance[0]).toBeCloseTo(2, 12);
  });

  it('rejects chains where absorption is not certain', () => {
    expect(
      absorptionAnalysis([
        [1, 0, 0],
        [0, 0, 1],
        [0, 1, 0],
      ]),
    ).toBeNull();
    expect(absorptionAnalysis(CYCLE3)).toBeNull();
  });

  it('classifies states as recurrent or transient with return probabilities', () => {
    const summary = recurrenceSummary([
      [0.5, 0.5, 0],
      [0, 0.3, 0.7],
      [0, 0.6, 0.4],
    ]);
    expect(summary.recurrent).toEqual([false, true, true]);
    expect(summary.returnProbability[0]).toBeCloseTo(0.5, 12);
    expect(summary.expectedVisits[0]).toBeCloseTo(2, 12);
    expect(summary.expectedVisits[1]).toBe(Infinity);
  });
});
