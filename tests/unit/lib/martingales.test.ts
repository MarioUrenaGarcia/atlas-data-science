import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  azumaBound,
  azumaTwoSided,
  boundedMartingalePath,
  coinDoobPath,
  compensator,
  deckDoobPath,
  doobL2Bound,
  doobMaximalBound,
  doublingPath,
  empiricalTwoSidedTail,
  ensembleMean,
  expectedExitTime,
  fairGameStep,
  firstExit,
  hitUpperProbability,
  losingStreakProbability,
  martingalePart,
  polyaLimit,
  polyaUrnPath,
  runningMaximum,
  shuffledDeck,
  simulatePaths,
  walkExpectedPositivePart,
  walkMaximumTail,
  walkMaximumTailCurve,
} from '../../../src/lib/stochastic/martingales.ts';

/** Exact P(max_{k <= n} S_k >= a) by enumerating the 2^n sign sequences. */
function enumeratedMaximumTail(n: number, a: number): number {
  let hits = 0;
  for (let code = 0; code < 2 ** n; code += 1) {
    let s = 0;
    let best = 0;
    for (let k = 0; k < n; k += 1) {
      s += (code >> k) & 1 ? 1 : -1;
      best = Math.max(best, s);
    }
    if (best >= a) hits += 1;
  }
  return hits / 2 ** n;
}

describe('fair games', () => {
  it('keeps the ensemble mean close to the initial value', () => {
    const random = new Random(11);
    for (const game of ['volado', 'dado', 'multiplicativo'] as const) {
      const paths = simulatePaths(20000, 10, 1, (value) => fairGameStep(game, value, random));
      const mean = ensembleMean(paths, 11);
      expect(mean[10]).toBeCloseTo(1, 0);
      expect(Math.abs((mean[10] ?? 0) - 1)).toBeLessThan(game === 'multiplicativo' ? 0.08 : 0.1);
    }
  });

  it('separates the predictable drift of a biased walk', () => {
    expect(compensator(10, 0.6)).toBeCloseTo(2, 12);
    const path = Float64Array.from([0, 1, 2, 1]);
    expect(Array.from(martingalePart(path, 0.75))).toEqual([0, 0.5, 1, -0.5]);
  });
});

describe('Doob martingales', () => {
  it('starts at E[X] and ends at X for the deck', () => {
    const deck = shuffledDeck(26, 52, new Random(3));
    const path = deckDoobPath(deck);
    expect(path).toHaveLength(52);
    expect(path[0]).toBeCloseTo(0.5, 12);
    expect(path[51]).toBe(deck[51] ? 1 : 0);
  });

  it('computes the share of red cards left', () => {
    const path = deckDoobPath([true, false, true]);
    expect(Array.from(path)).toEqual([2 / 3, 1 / 2, 1]);
  });

  it('starts at N p and ends at the number of heads for the coins', () => {
    const tosses = [true, false, true, true];
    const path = coinDoobPath(tosses, 0.3);
    expect(path[0]).toBeCloseTo(1.2, 12);
    expect(path[1]).toBeCloseTo(1 + 0.9, 12);
    expect(path[4]).toBe(3);
  });
});

describe('optional stopping', () => {
  it('finds the first exit', () => {
    const path = Float64Array.from([0, 1, 2, 1, 0, -1, -2, -3]);
    expect(firstExit(path, 2, -3)).toBe(2);
    expect(firstExit(path, 5, -5)).toBeNull();
  });

  it('matches the gambler ruin formulas', () => {
    expect(hitUpperProbability(3, 7)).toBeCloseTo(0.7, 12);
    expect(expectedExitTime(3, 7)).toBe(21);
    const random = new Random(5);
    let hits = 0;
    let duration = 0;
    const runs = 20000;
    for (let r = 0; r < runs; r += 1) {
      let s = 0;
      let n = 0;
      while (s < 3 && s > -7) {
        s += random.bernoulli(0.5) ? 1 : -1;
        n += 1;
      }
      if (s === 3) hits += 1;
      duration += n;
    }
    expect(hits / runs).toBeCloseTo(0.7, 1);
    expect(duration / runs).toBeCloseTo(21, -0.5);
  });
});

describe('Doob maximal inequalities', () => {
  it('matches the reflection principle against enumeration', () => {
    for (const [n, a] of [
      [2, 1],
      [3, 1],
      [8, 2],
      [10, 3],
      [12, 5],
    ] as const) {
      expect(walkMaximumTail(n, a)).toBeCloseTo(enumeratedMaximumTail(n, a), 12);
    }
    expect(walkMaximumTail(3, 1)).toBeCloseTo(0.625, 12);
    const curve = walkMaximumTailCurve(12, 14);
    curve.forEach((value, k) => expect(value).toBeCloseTo(enumeratedMaximumTail(12, k + 1), 12));
  });

  it('computes E[S_n^+] exactly', () => {
    expect(walkExpectedPositivePart(1)).toBeCloseTo(0.5, 12);
    expect(walkExpectedPositivePart(2)).toBeCloseTo(0.5, 12);
    expect(walkExpectedPositivePart(3)).toBeCloseTo(0.75, 12);
  });

  it('bounds the exact tail', () => {
    for (const lambda of [2, 5, 10, 20]) {
      const bound = doobMaximalBound(walkExpectedPositivePart(100), lambda);
      expect(walkMaximumTail(100, lambda)).toBeLessThanOrEqual(bound + 1e-12);
    }
    expect(doobL2Bound(50)).toBe(200);
  });

  it('computes running maxima', () => {
    expect(Array.from(runningMaximum(Float64Array.from([0, -1, 2, 1, 3])))).toEqual([
      0, 0, 2, 2, 3,
    ]);
  });
});

describe('Polya urn', () => {
  it('has a Beta limit with the initial composition as parameters', () => {
    expect(polyaLimit(2, 3)).toEqual({ a: 2, b: 3 });
    const random = new Random(9);
    const finals: number[] = [];
    for (let r = 0; r < 4000; r += 1) finals.push(polyaUrnPath(2, 3, 300, random).at(-1) ?? 0);
    const mean = finals.reduce((s, v) => s + v, 0) / finals.length;
    const variance = finals.reduce((s, v) => s + (v - mean) ** 2, 0) / finals.length;
    expect(mean).toBeCloseTo(0.4, 1);
    // Beta(2, 3) has variance a b / ((a + b)^2 (a + b + 1)) = 0.04; finite draws add a little less.
    expect(variance).toBeGreaterThan(0.034);
    expect(variance).toBeLessThan(0.044);
  });
});

describe('Azuma-Hoeffding', () => {
  it('evaluates the bound', () => {
    expect(azumaBound(2, 4)).toBeCloseTo(Math.exp(-0.5), 12);
    expect(azumaTwoSided(4, 4)).toBeCloseTo(2 * Math.exp(-2), 12);
    expect(azumaTwoSided(2, 4)).toBe(1);
    expect(azumaBound(0, 4)).toBe(1);
  });

  it('dominates the empirical tails of bounded martingales', () => {
    const random = new Random(21);
    for (const game of ['volado', 'uniforme', 'apuesta-variable'] as const) {
      const finals = Array.from(
        { length: 5000 },
        () => boundedMartingalePath(game, 100, random).at(-1) ?? 0,
      );
      for (const t of [10, 20, 30]) {
        expect(empiricalTwoSidedTail(finals, t)).toBeLessThanOrEqual(azumaTwoSided(t, 100));
      }
    }
  });
});

describe('doubling strategy', () => {
  it('never bets more than the capital or the table limit', () => {
    const random = new Random(1);
    const result = doublingPath(
      { bankroll: 100, baseBet: 1, tableLimit: 20, p: 0.5, rounds: 500 },
      random,
    );
    expect(result.largestBet).toBeLessThanOrEqual(20);
    expect(Math.min(...result.capital)).toBeGreaterThanOrEqual(0);
    expect(result.wagered[500]).toBeGreaterThan(0);
  });

  it('satisfies E[gain] = (2p - 1) E[wagered]', () => {
    const random = new Random(12);
    let gain = 0;
    let wagered = 0;
    const runs = 20000;
    const settings = { bankroll: 100, baseBet: 1, tableLimit: 50, p: 0.45, rounds: 60 };
    for (let r = 0; r < runs; r += 1) {
      const result = doublingPath(settings, random);
      gain += ((result.capital[60] ?? 0) - 100) / runs;
      wagered += (result.wagered[60] ?? 0) / runs;
    }
    expect(gain).toBeLessThan(0);
    expect(gain).toBeCloseTo((2 * 0.45 - 1) * wagered, 0);
  });

  it('has mean gain close to zero in a fair game', () => {
    const random = new Random(4);
    let total = 0;
    const runs = 20000;
    for (let r = 0; r < runs; r += 1) {
      total +=
        (doublingPath(
          { bankroll: 63, baseBet: 1, tableLimit: Infinity, p: 0.5, rounds: 50 },
          random,
        ).capital[50] ?? 0) - 63;
    }
    expect(Math.abs(total / runs)).toBeLessThan(0.6);
  });

  it('computes losing streak probabilities', () => {
    expect(losingStreakProbability(2, 2, 0.5)).toBeCloseTo(0.25, 12);
    expect(losingStreakProbability(3, 2, 0.5)).toBeCloseTo(3 / 8, 12);
    expect(losingStreakProbability(1, 1, 0.3)).toBeCloseTo(0.3, 12);
  });
});
