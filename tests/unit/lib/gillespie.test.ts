import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  gillespieStep,
  gillespieTrajectory,
  immigrationDeath,
  immigrationDeathMean,
  lotkaVolterra,
  rateEquations,
  sirFinalSize,
  sirSystem,
  stateAt,
} from '../../../src/lib/stochastic/gillespie.ts';

describe('Gillespie algorithm', () => {
  it('draws waiting times with mean 1 / a0 and reactions in proportion to propensities', () => {
    const system = immigrationDeath(3, 1);
    const random = new Random(2);
    const n = 100000;
    let tau = 0;
    let births = 0;
    for (let i = 0; i < n; i += 1) {
      const step = gillespieStep(system, [6], random);
      tau += step.tau;
      if (step.reaction === 0) births += 1;
    }
    // a0 = 3 + 6 = 9; birth probability 3/9.
    expect(tau / n).toBeCloseTo(1 / 9, 2);
    expect(births / n).toBeCloseTo(1 / 3, 2);
  });

  it('stops when no reaction can fire', () => {
    const system = sirSystem(2, 1, 50);
    const step = gillespieStep(system, [50, 0, 0], new Random(1));
    expect(step.reaction).toBe(-1);
    expect(step.tau).toBe(Number.POSITIVE_INFINITY);
  });

  it('reaches the Poisson stationary law of immigration and death', () => {
    const system = immigrationDeath(10, 1);
    const random = new Random(7);
    const values: number[] = [];
    for (let r = 0; r < 3000; r += 1) {
      const path = gillespieTrajectory(system, [0], 8, random);
      values.push(stateAt(path, 8)[0] ?? 0);
    }
    const m = values.reduce((s, v) => s + v, 0) / values.length;
    const v = values.reduce((s, x) => s + (x - m) ** 2, 0) / (values.length - 1);
    const exactMean = immigrationDeathMean(10, 1, 0, 8);
    expect(m).toBeCloseTo(exactMean, 0);
    // Started at 0 the count is Poisson at every time, so variance equals mean.
    expect(v / m).toBeCloseTo(1, 1);
  });

  it('conserves the population in SIR', () => {
    const path = gillespieTrajectory(sirSystem(3, 1, 200), [195, 5, 0], 50, new Random(3));
    for (const state of path.states) expect(state.reduce((s, x) => s + x, 0)).toBe(200);
  });

  it('returns the right state of a step trajectory', () => {
    const path = { times: [0, 1, 2.5], states: [[0], [1], [2]], events: 2 };
    expect(stateAt(path, 0.5)).toEqual([0]);
    expect(stateAt(path, 1)).toEqual([1]);
    expect(stateAt(path, 9)).toEqual([2]);
  });
});

describe('rate equations', () => {
  it('integrates exponential relaxation accurately', () => {
    const { times, states } = rateEquations(immigrationDeath(5, 0.5), [0], 4, 0.05);
    const last = states.at(-1)?.[0] ?? 0;
    expect(times.at(-1)).toBeCloseTo(4, 12);
    expect(last).toBeCloseTo(immigrationDeathMean(5, 0.5, 0, 4), 6);
  });

  it('conserves a Lotka-Volterra invariant', () => {
    const [a, b, c] = [1, 0.02, 1];
    const invariant = ([x = 0, y = 0]: number[]) =>
      b * x - c * Math.log(x) + b * y - a * Math.log(y);
    const { states } = rateEquations(lotkaVolterra(a, b, c), [60, 40], 10, 0.01);
    expect(invariant(states.at(-1) ?? [])).toBeCloseTo(invariant([60, 40]), 6);
  });

  it('solves the SIR final-size equation', () => {
    const z = sirFinalSize(2);
    expect(z).toBeCloseTo(0.7968, 4);
    expect(z).toBeCloseTo(1 - Math.exp(-2 * z), 12);
  });
});
