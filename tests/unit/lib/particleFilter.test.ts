import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  effectiveSampleSize,
  gaussianLogDensity,
  kalmanStep,
  LINEAR_COEFFICIENT,
  normalizeLogWeights,
  propagate,
  reweight,
  simulateStateModel,
  stateModel,
  systematicResample,
  weightedMoments,
} from '../../../src/lib/stochastic/particleFilter.ts';

describe('particle filter helpers', () => {
  it('normalizes log weights without underflow', () => {
    const weights = normalizeLogWeights([-1000, -1000 + Math.log(3)]);
    expect(weights[0]).toBeCloseTo(0.25, 12);
    expect(weights[1]).toBeCloseTo(0.75, 12);
  });

  it('computes the effective sample size', () => {
    expect(effectiveSampleSize([0.25, 0.25, 0.25, 0.25])).toBeCloseTo(4, 12);
    expect(effectiveSampleSize([1, 0, 0, 0])).toBeCloseTo(1, 12);
  });

  it('resamples systematically', () => {
    expect(systematicResample([0.5, 0.25, 0.25], 0.5)).toEqual([0, 0, 2]);
    const weights = [0.1, 0.4, 0.2, 0.3];
    const indices = systematicResample(weights, 0.37);
    weights.forEach((w, i) => {
      const copies = indices.filter((index) => index === i).length;
      expect(copies).toBeGreaterThanOrEqual(Math.floor(4 * w));
      expect(copies).toBeLessThanOrEqual(Math.ceil(4 * w));
    });
  });

  it('evaluates the normal log density', () => {
    expect(gaussianLogDensity(0, 0, 1)).toBeCloseTo(-0.5 * Math.log(2 * Math.PI), 12);
  });

  it('computes weighted moments', () => {
    const { mean, sd } = weightedMoments([0, 2], [0.5, 0.5]);
    expect(mean).toBe(1);
    expect(sd).toBe(1);
  });

  it('performs a Kalman step', () => {
    const next = kalmanStep({ mean: 0, variance: 1 }, 2, 1, 1, 1);
    expect(next.mean).toBeCloseTo(4 / 3, 12);
    expect(next.variance).toBeCloseTo(2 / 3, 12);
  });
});

describe('bootstrap particle filter', () => {
  it('approaches the Kalman filter in the linear Gaussian model', () => {
    const random = new Random(31);
    const model = stateModel('lineal');
    const processSd = 1;
    const observationSd = 1;
    const { observations } = simulateStateModel(model, 30, processSd, observationSd, random);
    const count = 20000;
    let particles = Array.from({ length: count }, () =>
      random.normal(model.initialMean, model.initialSd),
    );
    let kalman = { mean: model.initialMean, variance: model.initialSd ** 2 };
    observations.forEach((y, index) => {
      particles = propagate(particles, model, index + 1, processSd, random);
      const weights = reweight(
        particles,
        new Array<number>(count).fill(1 / count),
        y,
        model,
        observationSd,
      );
      kalman = kalmanStep(kalman, y, LINEAR_COEFFICIENT, processSd, observationSd);
      const { mean, sd } = weightedMoments(particles, weights);
      expect(mean).toBeCloseTo(kalman.mean, 1);
      expect(sd).toBeCloseTo(Math.sqrt(kalman.variance), 1);
      const indices = systematicResample(weights, random.next());
      particles = indices.map((i) => particles[i] ?? 0);
    });
  });
});
