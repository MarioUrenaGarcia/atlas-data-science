import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  birthDeathGenerator,
  birthDeathStationary,
  ctmcStationary,
  embeddedChain,
  exitRates,
  generatorFromRates,
  holdingTimes,
  matrixExponential,
  occupationTimes,
  semiMarkovTimeFractions,
  simulateCtmc,
  stateAt,
} from '../../../src/lib/stochastic/ctmc.ts';

const LAMBDA = 2;
const MU = 3;
const TWO_STATE = generatorFromRates([
  [0, LAMBDA],
  [MU, 0],
]);

describe('generators', () => {
  it('builds rows that sum to zero', () => {
    const q = generatorFromRates([
      [0, 1, 2],
      [0.5, 0, 0.5],
      [3, 0, 0],
    ]);
    expect(q[0]).toEqual([-3, 1, 2]);
    expect(q.every((row) => Math.abs(row.reduce((t, v) => t + v, 0)) < 1e-12)).toBe(true);
    expect(exitRates(q)).toEqual([3, 1, 3]);
    expect(embeddedChain(q)[0]).toEqual([0, 1 / 3, 2 / 3]);
  });

  it('keeps absorbing states in the jump chain', () => {
    const q = generatorFromRates([
      [0, 1],
      [0, 0],
    ]);
    expect(embeddedChain(q)[1]).toEqual([0, 1]);
  });
});

describe('matrix exponential', () => {
  it('matches the two-state closed form', () => {
    const s = LAMBDA + MU;
    for (const t of [0, 0.1, 0.5, 2, 10]) {
      const p = matrixExponential(TWO_STATE, t);
      const p00 = MU / s + (LAMBDA / s) * Math.exp(-s * t);
      const p11 = LAMBDA / s + (MU / s) * Math.exp(-s * t);
      expect(p[0]?.[0]).toBeCloseTo(p00, 10);
      expect(p[1]?.[1]).toBeCloseTo(p11, 10);
      expect((p[0]?.[0] ?? 0) + (p[0]?.[1] ?? 0)).toBeCloseTo(1, 12);
    }
  });

  it('satisfies the semigroup property P(s + t) = P(s) P(t)', () => {
    const q = generatorFromRates([
      [0, 1, 0.5],
      [2, 0, 1],
      [0.2, 0.3, 0],
    ]);
    const a = matrixExponential(q, 0.7);
    const b = matrixExponential(q, 1.1);
    const ab = matrixExponential(q, 1.8);
    for (let i = 0; i < 3; i += 1)
      for (let j = 0; j < 3; j += 1) {
        const product = [0, 1, 2].reduce((t, k) => t + (a[i]?.[k] ?? 0) * (b[k]?.[j] ?? 0), 0);
        expect(product).toBeCloseTo(ab[i]?.[j] ?? 0, 10);
      }
  });
});

describe('stationary distributions', () => {
  it('solves pi Q = 0', () => {
    const pi = ctmcStationary(TWO_STATE);
    expect(pi?.[0]).toBeCloseTo(MU / (LAMBDA + MU), 12);
    expect(pi?.[1]).toBeCloseTo(LAMBDA / (LAMBDA + MU), 12);
  });

  it('gives a truncated geometric law for a constant birth-death chain', () => {
    const size = 6;
    const birth = Array.from({ length: size }, (_, n) => (n < size - 1 ? 1 : 0));
    const death = Array.from({ length: size }, (_, n) => (n > 0 ? 2 : 0));
    const pi = birthDeathStationary(birth, death);
    const rho = 0.5;
    const normalizer = (1 - rho ** size) / (1 - rho);
    pi.forEach((value, n) => expect(value).toBeCloseTo(rho ** n / normalizer, 12));
    const fromGenerator = ctmcStationary(birthDeathGenerator(birth, death));
    fromGenerator?.forEach((value, n) => expect(value).toBeCloseTo(pi[n] ?? 0, 10));
  });

  it('weights the embedded stationary law by mean holding times', () => {
    expect(semiMarkovTimeFractions([0.5, 0.5], [1, 3])).toEqual([0.25, 0.75]);
  });
});

describe('simulation', () => {
  it('spends long-run time fractions equal to the stationary distribution', () => {
    const path = simulateCtmc(TWO_STATE, 0, 5000, new Random(8));
    const times = occupationTimes(path, 5000, 2);
    expect(Math.abs((times[0] ?? 0) / 5000 - 0.6)).toBeLessThan(0.02);
  });

  it('has exponential holding times with rate q_i', () => {
    const path = simulateCtmc(TWO_STATE, 0, 20000, new Random(2));
    const holds = holdingTimes(path, 2);
    const mean0 = (holds[0] ?? []).reduce((t, v) => t + v, 0) / (holds[0]?.length ?? 1);
    expect(Math.abs(mean0 - 1 / LAMBDA)).toBeLessThan(0.02);
    expect(stateAt(path, 0)).toBe(0);
    const second = path[1];
    if (second) expect(stateAt(path, second.time + 1e-9)).toBe(second.state);
  });
});
