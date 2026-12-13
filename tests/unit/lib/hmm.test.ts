import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  agreement,
  backward,
  baumWelchStep,
  bruteForceLikelihood,
  forward,
  pathProbability,
  pointwiseArgmax,
  sampleHmm,
  smoothed,
  viterbi,
  type Hmm,
} from '../../../src/lib/stochastic/hmm.ts';

/** Healthy and fever example: observations normal (0), cold (1), dizzy (2). */
const CLINIC: Hmm = {
  initial: [0.6, 0.4],
  transition: [
    [0.7, 0.3],
    [0.4, 0.6],
  ],
  emission: [
    [0.5, 0.4, 0.1],
    [0.1, 0.3, 0.6],
  ],
};

const CASINO: Hmm = {
  initial: [0.5, 0.5],
  transition: [
    [0.95, 0.05],
    [0.1, 0.9],
  ],
  emission: [
    [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    [0.1, 0.1, 0.1, 0.1, 0.1, 0.5],
  ],
};

/** Smoothed probabilities by brute-force enumeration of hidden paths. */
function bruteForcePosterior(model: Hmm, observations: number[]): number[][] {
  const size = model.initial.length;
  const length = observations.length;
  const result = Array.from({ length }, () => new Array<number>(size).fill(0));
  let total = 0;
  for (let code = 0; code < size ** length; code += 1) {
    const states: number[] = [];
    let rest = code;
    for (let t = 0; t < length; t += 1) {
      states.push(rest % size);
      rest = Math.floor(rest / size);
    }
    const p = pathProbability(model, states, observations);
    total += p;
    states.forEach((state, t) => {
      const row = result[t];
      if (row) row[state] = (row[state] ?? 0) + p;
    });
  }
  return result.map((row) => row.map((value) => value / total));
}

describe('forward algorithm', () => {
  it('matches the brute-force likelihood', () => {
    const observations = [0, 1, 2];
    const { logLikelihood } = forward(CLINIC, observations);
    expect(Math.exp(logLikelihood)).toBeCloseTo(bruteForceLikelihood(CLINIC, observations), 14);
    const rolls = [5, 5, 1, 5, 3, 5, 5];
    expect(Math.exp(forward(CASINO, rolls).logLikelihood)).toBeCloseTo(
      bruteForceLikelihood(CASINO, rolls),
      14,
    );
  });

  it('gives the filtered probabilities at the first step', () => {
    const { alpha, scales } = forward(CLINIC, [0]);
    // P(normal) = 0.6 * 0.5 + 0.4 * 0.1 = 0.34.
    expect(scales[0]).toBeCloseTo(0.34, 14);
    expect(alpha[0]?.[0]).toBeCloseTo(0.3 / 0.34, 14);
  });

  it('stays finite for long sequences', () => {
    const sample = sampleHmm(CASINO, 2000, new Random(2));
    const { logLikelihood } = forward(CASINO, sample.observations);
    expect(Number.isFinite(logLikelihood)).toBe(true);
    expect(logLikelihood).toBeLessThan(0);
  });
});

describe('forward-backward smoothing', () => {
  it('matches brute-force posteriors', () => {
    const observations = [5, 0, 5, 5, 2, 5];
    const { alpha, scales } = forward(CASINO, observations);
    const gamma = smoothed(alpha, backward(CASINO, observations, scales));
    const exact = bruteForcePosterior(CASINO, observations);
    gamma.forEach((row, t) =>
      row.forEach((value, i) => expect(value).toBeCloseTo(exact[t]?.[i] ?? 0, 12)),
    );
  });

  it('equals filtering at the last time', () => {
    const observations = [0, 2, 2, 1];
    const { alpha, scales } = forward(CLINIC, observations);
    const gamma = smoothed(alpha, backward(CLINIC, observations, scales));
    expect(gamma[3]?.[0]).toBeCloseTo(alpha[3]?.[0] ?? 0, 14);
  });
});

describe('Viterbi algorithm', () => {
  it('reproduces the healthy and fever example', () => {
    const result = viterbi(CLINIC, [0, 1, 2]);
    expect(result.path).toEqual([0, 0, 1]);
    expect(Math.exp(result.logProbability)).toBeCloseTo(0.01512, 12);
  });

  it('finds the most probable path by enumeration', () => {
    const observations = [5, 5, 0, 5, 5, 5, 1, 2];
    const result = viterbi(CASINO, observations);
    let best = 0;
    for (let code = 0; code < 2 ** observations.length; code += 1) {
      const states = observations.map((_, t) => (code >> t) & 1);
      best = Math.max(best, pathProbability(CASINO, states, observations));
    }
    expect(Math.exp(result.logProbability)).toBeCloseTo(best, 14);
    expect(pathProbability(CASINO, result.path, observations)).toBeCloseTo(best, 14);
  });
});

describe('Baum-Welch', () => {
  it('never decreases the likelihood and keeps stochastic rows', () => {
    const sample = sampleHmm(CASINO, 400, new Random(8));
    let model: Hmm = {
      initial: [0.5, 0.5],
      transition: [
        [0.8, 0.2],
        [0.3, 0.7],
      ],
      emission: [
        [0.2, 0.2, 0.15, 0.15, 0.15, 0.15],
        [0.1, 0.1, 0.15, 0.15, 0.2, 0.3],
      ],
    };
    let previous = -Infinity;
    for (let iteration = 0; iteration < 15; iteration += 1) {
      const step = baumWelchStep(model, sample.observations);
      expect(step.logLikelihood).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = step.logLikelihood;
      model = step.model;
      for (const row of [...model.transition, ...model.emission]) {
        expect(row.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
      }
    }
    expect(model.emission[1]?.[5] ?? 0).toBeGreaterThan(0.3);
  });
});

describe('helpers', () => {
  it('compares sequences and takes pointwise maxima', () => {
    expect(agreement([0, 1, 1, 0], [0, 1, 0, 0])).toBe(0.75);
    expect(
      pointwiseArgmax([
        [0.2, 0.8],
        [0.6, 0.4],
      ]),
    ).toEqual([1, 0]);
  });
});
