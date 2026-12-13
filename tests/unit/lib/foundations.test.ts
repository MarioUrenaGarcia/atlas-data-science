import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  ar1Moments,
  ar1StationaryVariance,
  atomStatuses,
  checkStoppingRule,
  findCounterexample,
  correlationAt,
  incrementCovariance,
  isKnownAt,
  outcomeLabel,
  simulateAR1,
  stoppingDecision,
  stoppingRuleTime,
  timeKnown,
  walkFromOutcome,
} from '../../../src/lib/stochastic/foundations.ts';
import {
  covarianceMatrix,
  kernelValue,
  sampleGaussianProcess,
  stableCholesky,
  timeGrid,
} from '../../../src/lib/stochastic/gaussianProcess.ts';

const FLIPS = 4;
const OUTCOMES = 2 ** FLIPS;

function eventFrom(predicate: (outcome: number) => boolean): boolean[] {
  return Array.from({ length: OUTCOMES }, (_, outcome) => predicate(outcome));
}

describe('coin-flip filtration', () => {
  it('encodes outcomes as flip sequences and walks', () => {
    expect(outcomeLabel(0b1010, FLIPS)).toBe('SASA');
    expect(Array.from(walkFromOutcome(0b1101, FLIPS))).toEqual([0, 1, 2, 1, 2]);
  });

  it('decides when each event becomes known', () => {
    const firstHeads = eventFrom((o) => walkFromOutcome(o, FLIPS)[1] === 1);
    const threeHeads = eventFrom((o) => (walkFromOutcome(o, FLIPS)[4] ?? 0) >= 2);
    const evenAtTwo = eventFrom((o) => walkFromOutcome(o, FLIPS)[2] === 0);
    expect(timeKnown(firstHeads, FLIPS)).toBe(1);
    expect(timeKnown(evenAtTwo, FLIPS)).toBe(2);
    expect(timeKnown(threeHeads, FLIPS)).toBe(4);
    expect(isKnownAt(threeHeads, 3, FLIPS)).toBe(false);
    // After SSS the event is certain, after AAA impossible, other atoms are mixed.
    const statuses = atomStatuses(threeHeads, 3, FLIPS);
    expect(statuses[7]).toBe('dentro');
    expect(statuses[0]).toBe('fuera');
    expect(statuses[3]).toBe('mezclado');
  });
});

describe('stopping rules', () => {
  it('computes the time chosen by each rule', () => {
    const path = walkFromOutcome(0b0111, FLIPS); // A S S S: 0, -1, 0, 1, 2
    expect(stoppingRuleTime('primera-llegada', path, 1)).toBe(3);
    expect(stoppingRuleTime('dos-soles-seguidos', path, 1)).toBe(3);
    expect(stoppingRuleTime('momento-del-maximo', path, 1)).toBe(4);
    expect(stoppingRuleTime('antes-de-llegar', path, 1)).toBe(2);
    expect(stoppingRuleTime('ultimo-cero', path, 1)).toBe(2);
  });

  it('separates stopping times from rules that look ahead', () => {
    for (const flips of [4, 6]) {
      expect(checkStoppingRule('primera-llegada', flips, 2).isStoppingTime).toBe(true);
      expect(checkStoppingRule('dos-soles-seguidos', flips, 2).isStoppingTime).toBe(true);
      expect(checkStoppingRule('momento-del-maximo', flips, 2).isStoppingTime).toBe(false);
      expect(checkStoppingRule('antes-de-llegar', flips, 2).isStoppingTime).toBe(false);
      expect(checkStoppingRule('ultimo-cero', flips, 2).isStoppingTime).toBe(false);
    }
    const check = checkStoppingRule('antes-de-llegar', 4, 1);
    expect(check.counterexample).not.toBeNull();
  });
});

describe('AR(1)', () => {
  it('has the exact moments', () => {
    expect(ar1StationaryVariance(0.8, 1)).toBeCloseTo(1 / 0.36, 12);
    const { mean, variance } = ar1Moments(3, 0.5, 2, 8);
    expect(mean).toBeCloseTo(1, 12);
    expect(variance).toBeCloseTo((4 * (1 - 1 / 64)) / 0.75, 12);
  });

  it('simulations started at the stationary law keep its variance', () => {
    const random = new Random(11);
    const values = Array.from({ length: 20000 }, () => simulateAR1(5, 0.7, 1, 0, random, true));
    for (const t of [0, 5]) {
      const xs = values.map((path) => path[t] ?? 0);
      const m = xs.reduce((a, b) => a + b, 0) / xs.length;
      const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1);
      expect(Math.abs(m)).toBeLessThan(0.05);
      expect(Math.abs(v - 1 / 0.51) / (1 / 0.51)).toBeLessThan(0.04);
    }
  });
});

describe('covariance functions and increments', () => {
  const brownian = (s: number, t: number) => Math.min(s, t);
  it('Brownian increments on disjoint intervals are uncorrelated', () => {
    expect(incrementCovariance(brownian, 0, 1, 1, 3)).toBeCloseTo(0, 12);
    expect(incrementCovariance(brownian, 1, 2, 1, 2)).toBeCloseTo(1, 12);
    expect(correlationAt(brownian, 1, 4)).toBeCloseTo(0.5, 12);
  });

  it('Ornstein-Uhlenbeck increments are correlated', () => {
    const ou = (s: number, t: number) =>
      kernelValue('exponencial', s, t, {
        length: 1,
        variance: 1,
        period: 1,
      });
    const value = incrementCovariance(ou, 0, 1, 1, 2);
    const expected = 2 * Math.exp(-1) - 1 - Math.exp(-2);
    expect(value).toBeCloseTo(expected, 12);
    expect(value).toBeLessThan(0);
  });
});

describe('Gaussian processes', () => {
  const parameters = { length: 0.3, variance: 2, period: 1 };

  it('kernels have the expected values', () => {
    expect(kernelValue('cuadratico-exponencial', 0, 0.3, parameters)).toBeCloseTo(
      2 * Math.exp(-0.5),
      12,
    );
    expect(kernelValue('exponencial', 1, 1.3, parameters)).toBeCloseTo(2 * Math.exp(-1), 12);
    expect(kernelValue('browniano', 0.4, 0.9, parameters)).toBeCloseTo(0.8, 12);
    expect(kernelValue('periodico', 0, 1, parameters)).toBeCloseTo(2, 12);
  });

  it('stable Cholesky reproduces a smooth covariance', () => {
    const times = timeGrid(0, 1, 40);
    const matrix = covarianceMatrix(times, 'cuadratico-exponencial', parameters);
    const factor = stableCholesky(matrix);
    const i = 10;
    const j = 14;
    let product = 0;
    for (let k = 0; k < times.length; k += 1)
      product += (factor[i]?.[k] ?? 0) * (factor[j]?.[k] ?? 0);
    expect(product).toBeCloseTo(matrix[i]?.[j] ?? 0, 5);
  });

  it('samples have the kernel covariance', () => {
    const times = [0.2, 0.5, 1];
    const samples = sampleGaussianProcess(times, 'browniano', parameters, 30000, new Random(5));
    const cov = (a: number, b: number) =>
      samples.reduce((sum, path) => sum + (path[a] ?? 0) * (path[b] ?? 0), 0) / samples.length;
    expect(cov(0, 0)).toBeCloseTo(0.4, 1);
    expect(cov(1, 2)).toBeCloseTo(1, 1);
    expect(Math.abs(cov(0, 2) - 0.4)).toBeLessThan(0.03);
  });
});

describe('decisions from partial information', () => {
  it('a stopping time is always decided by the past', () => {
    expect(stoppingDecision('primera-llegada', [1, 1], 6, 2)).toBe('para');
    expect(stoppingDecision('primera-llegada', [1, 1, -1], 6, 2)).toBe('ya-paro');
    expect(stoppingDecision('primera-llegada', [1], 6, 2)).toBe('sigue');
    for (let k = 0; k <= 6; k += 1) {
      const prefix = [1, -1, 1, 1, -1, -1].slice(0, k);
      expect(stoppingDecision('dos-soles-seguidos', prefix, 6, 2)).not.toBe('indeciso');
    }
  });

  it('looking-ahead rules leave decisions open', () => {
    expect(stoppingDecision('antes-de-llegar', [1], 6, 2)).toBe('indeciso');
    expect(stoppingDecision('momento-del-maximo', [1, 1], 6, 2)).toBe('indeciso');
    expect(stoppingDecision('ultimo-cero', [1, -1], 6, 2)).toBe('indeciso');
  });
});

describe('findCounterexample', () => {
  it('returns null for a stopping time and a valid pair otherwise', () => {
    expect(findCounterexample('primera-llegada', 8, 2, 4)).toBeNull();
    const witness = findCounterexample('momento-del-maximo', 8, 2, 4);
    expect(witness).not.toBeNull();
    if (!witness) return;
    const { k, outcome, other } = witness;
    expect(k).toBe(4);
    // Same first k flips: the high bits agree.
    expect(outcome >> (8 - k)).toBe(other >> (8 - k));
    const first = stoppingRuleTime('momento-del-maximo', walkFromOutcome(outcome, 8), 2);
    const second = stoppingRuleTime('momento-del-maximo', walkFromOutcome(other, 8), 2);
    expect(first === k).not.toBe(second === k);
  });
});
