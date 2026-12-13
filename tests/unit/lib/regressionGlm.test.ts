import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  devianceR2,
  fitGlm,
  fitHurdlePoisson,
  fitMultinomial,
  fitNegativeBinomial,
  fitOrdinal,
  fitZeroInflatedPoisson,
  LINKS,
  multinomialProbabilities,
  poissonDispersion,
} from '../../../src/lib/regression/glm.ts';
import { designMatrix, ols } from '../../../src/lib/regression/linear.ts';

const random = new Random(11);
const xs = Array.from({ length: 200 }, () => random.uniform(-2, 2));
const X = designMatrix([xs]);

describe('links', () => {
  it('invert each other', () => {
    for (const name of ['identidad', 'logit', 'probit', 'log', 'inversa'] as const) {
      const link = LINKS[name];
      const mu = name === 'identidad' ? 3.2 : name === 'log' || name === 'inversa' ? 2.5 : 0.3;
      expect(link.inverse(link.link(mu))).toBeCloseTo(mu, 8);
    }
  });
});

describe('IRLS', () => {
  it('reproduces OLS with the gaussian family and identity link', () => {
    const y = xs.map((v) => 1 + 2 * v + random.normal(0, 0.3));
    const glm = fitGlm(X, y, 'gaussiana');
    const linear = ols(X, y);
    glm.coefficients.forEach((b, j) => expect(b).toBeCloseTo(linear?.coefficients[j] ?? 0, 9));
    expect(glm.deviance).toBeCloseTo(linear?.rss ?? 0, 8);
  });

  it('solves the score equations of the canonical logistic model', () => {
    const y = xs.map((v) => (random.uniform() < 1 / (1 + Math.exp(-(0.5 + 1.5 * v))) ? 1 : 0));
    const fit = fitGlm(X, y, 'binomial');
    expect(fit.converged).toBe(true);
    for (let j = 0; j < 2; j += 1) {
      expect(
        X.reduce((s, row, i) => s + (row[j] ?? 0) * ((y[i] ?? 0) - (fit.mu[i] ?? 0)), 0),
      ).toBeCloseTo(0, 6);
    }
    expect(fit.coefficients[1]).toBeGreaterThan(0.8);
    for (let k = 1; k < fit.history.length; k += 1)
      expect(fit.history[k]).toBeLessThanOrEqual((fit.history[k - 1] ?? 0) + 1e-9);
    expect(devianceR2(fit)).toBeGreaterThan(0);
  });

  it('maximizes the probit likelihood', () => {
    const y = xs.map((v) => (random.uniform() < 0.5 + 0.2 * v ? 1 : 0));
    const fit = fitGlm(X, y, 'binomial', { link: 'probit' });
    const loglik = (b: number[]) =>
      xs.reduce((s, v, i) => {
        const p = Math.min(
          1 - 1e-12,
          Math.max(1e-12, LINKS.probit.inverse((b[0] ?? 0) + (b[1] ?? 0) * v)),
        );
        return s + ((y[i] ?? 0) === 1 ? Math.log(p) : Math.log(1 - p));
      }, 0);
    const best = loglik(fit.coefficients);
    expect(loglik([(fit.coefficients[0] ?? 0) + 0.01, fit.coefficients[1] ?? 0])).toBeLessThan(
      best,
    );
    expect(loglik([fit.coefficients[0] ?? 0, (fit.coefficients[1] ?? 0) - 0.01])).toBeLessThan(
      best,
    );
  });

  it('turns an intercept only Poisson model with exposure into a rate', () => {
    const exposure = [1, 2, 3, 4];
    const counts = [2, 3, 7, 8];
    const fit = fitGlm(
      exposure.map(() => [1]),
      counts,
      'poisson',
      { offset: exposure.map(Math.log) },
    );
    expect(Math.exp(fit.coefficients[0] ?? 0)).toBeCloseTo(20 / 10, 8);
  });

  it('flags overdispersion and estimates theta of a negative binomial', () => {
    const theta = 2;
    const y = xs.map((v) => {
      const mu = Math.exp(1 + 0.5 * v);
      const lambda = random.gamma(theta, theta / mu);
      return random.poisson(lambda);
    });
    const poisson = fitGlm(X, y, 'poisson');
    expect(poissonDispersion(y, poisson.mu, 2)).toBeGreaterThan(1.5);
    const nb = fitNegativeBinomial(X, y);
    expect(nb.theta).toBeGreaterThan(1);
    expect(nb.theta).toBeLessThan(4);
    expect(nb.aic).toBeLessThan(poisson.aic);
  });

  it('fits a gamma model with log link', () => {
    const y = xs.map((v) => random.gamma(4, 4 / Math.exp(0.5 + 0.3 * v)));
    const fit = fitGlm(X, y, 'gamma');
    expect(fit.coefficients[1]).toBeCloseTo(0.3, 1);
    expect(fit.dispersion).toBeCloseTo(0.25, 1);
  });
});

describe('zero heavy counts', () => {
  it('recovers the share of structural zeros', () => {
    const y = xs.map((v) => (random.uniform() < 0.3 ? 0 : random.poisson(Math.exp(1 + 0.4 * v))));
    const zip = fitZeroInflatedPoisson(X, y);
    expect(zip.pi).toBeGreaterThan(0.2);
    expect(zip.pi).toBeLessThan(0.4);
    expect(zip.coefficients[1]).toBeCloseTo(0.4, 0);
  });

  it('matches the truncated Poisson mean in the hurdle model', () => {
    const y = [0, 0, 0, 1, 1, 2, 3, 2, 1, 4];
    const hurdle = fitHurdlePoisson(y);
    expect(hurdle.crossProbability).toBeCloseTo(0.7, 12);
    expect(hurdle.lambda / (1 - Math.exp(-hurdle.lambda))).toBeCloseTo(14 / 7, 8);
  });
});

describe('multinomial and ordinal', () => {
  it('gives probabilities that sum to one and favor the right class', () => {
    const labels = xs.map((v) => (v < -0.7 ? 0 : v < 0.7 ? 1 : 2));
    const w = fitMultinomial(X, labels, 3, 1500, 1);
    const probs = multinomialProbabilities(w, [1, 1.8]);
    expect(probs.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 12);
    expect(probs.indexOf(Math.max(...probs))).toBe(2);
    expect(
      multinomialProbabilities(w, [1, -1.8]).indexOf(
        Math.max(...multinomialProbabilities(w, [1, -1.8])),
      ),
    ).toBe(0);
  });

  it('keeps the cut points increasing and the slope positive for increasing categories', () => {
    const labels = xs.map((v) => {
      const latent = 1.2 * v + random.normal(0, 0.6);
      return latent < -0.8 ? 0 : latent < 0.8 ? 1 : 2;
    });
    const model = fitOrdinal(xs, labels, 3);
    expect(model.cutpoints[1]).toBeGreaterThan(model.cutpoints[0] ?? 0);
    expect(model.slope).toBeGreaterThan(0.5);
  });
});
