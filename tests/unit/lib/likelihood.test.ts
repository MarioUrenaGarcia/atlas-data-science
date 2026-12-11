import { describe, expect, it } from 'vitest';
import {
  cauchyDerivatives,
  cauchyLogLikelihood,
  cramerRaoBound,
  emStep,
  gammaMethodOfMoments,
  mixtureLogLikelihood,
  MODELS,
  newtonStep,
} from '../../../src/lib/inference/likelihood.ts';
import { Random } from '../../../src/lib/random/index.ts';

const numericDerivative = (f: (t: number) => number, t: number, h = 1e-5) =>
  (f(t + h) - f(t - h)) / (2 * h);

describe('likelihood models', () => {
  const data: Record<string, number[]> = {
    bernoulli: [1, 0, 1, 1, 0, 1],
    poisson: [2, 4, 1, 3, 0],
    'normal-media': [1.2, 0.4, 2.1, 1.7],
    exponencial: [0.5, 1.2, 0.3, 2.0],
  };
  for (const model of Object.values(MODELS)) {
    it(`${model.id}: score and information are derivatives, and the score vanishes at the MLE`, () => {
      const d = data[model.id] ?? [];
      const t = model.id === 'bernoulli' ? 0.4 : 1.3;
      expect(model.score(d, t)).toBeCloseTo(
        numericDerivative((x) => model.logLikelihood(d, x), t),
        4,
      );
      expect(model.observedInformation(d, t)).toBeCloseTo(
        -numericDerivative((x) => model.score(d, x), t),
        3,
      );
      expect(model.score(d, model.mle(d))).toBeCloseTo(0, 8);
    });
  }

  it('gives the Cramér-Rao bound', () => {
    expect(cramerRaoBound(MODELS.bernoulli, 0.5, 100)).toBeCloseTo(0.0025, 12);
    expect(cramerRaoBound(MODELS.poisson, 2, 10)).toBeCloseTo(0.2, 12);
  });

  it('estimates gamma parameters by the method of moments', () => {
    const r = new Random(1);
    const xs = Array.from({ length: 20000 }, () => r.gamma(3, 2));
    const fit = gammaMethodOfMoments(xs);
    expect(fit.alpha).toBeCloseTo(3, 0);
    expect(fit.beta).toBeCloseTo(2, 0);
  });

  it('Newton steps on the Cauchy location climb to a stationary point', () => {
    const d = [-0.4, 0.2, 0.5, 1.1];
    const { d1 } = cauchyDerivatives(d, 0.3);
    expect(d1).toBeCloseTo(
      numericDerivative((t) => cauchyLogLikelihood(d, t), 0.3),
      4,
    );
    let t = 0.3;
    for (let k = 0; k < 20; k += 1) t = newtonStep(d, t);
    expect(cauchyDerivatives(d, t).d1).toBeCloseTo(0, 8);
  });

  it('EM never decreases the mixture log-likelihood', () => {
    const r = new Random(5);
    const xs = Array.from({ length: 300 }, (_, i) =>
      i % 3 === 0 ? r.normal(4, 1) : r.normal(-1, 0.7),
    );
    let s = { weight: 0.5, mu1: 0, mu2: 1, sigma1: 2, sigma2: 2 };
    let previous = mixtureLogLikelihood(xs, s);
    for (let k = 0; k < 30; k += 1) {
      s = emStep(xs, s);
      const current = mixtureLogLikelihood(xs, s);
      expect(current).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = current;
    }
    const means = [s.mu1, s.mu2].sort((a, b) => a - b);
    expect(means[0]).toBeCloseTo(-1, 0);
    expect(means[1]).toBeCloseTo(4, 0);
  });
});
