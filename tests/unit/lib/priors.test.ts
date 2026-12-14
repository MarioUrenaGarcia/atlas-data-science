import { describe, expect, it } from 'vitest';
import {
  betaOnLogit,
  elicitBeta,
  flatLogitArea,
  grid,
  jeffreysBernoulli,
  jeffreysOnLogit,
  logit,
  logitLogLikelihood,
  sigmaPosterior,
  sigmoid,
  trapezoid,
} from '../../../src/lib/bayes/priors.ts';
import { beta, chiSquare, logBeta } from '../../../src/lib/distributions/index.ts';

describe('prior densities on two scales', () => {
  it('turns the uniform prior on p into the standard logistic density on the log-odds', () => {
    const f = betaOnLogit(1, 1);
    expect(f(0)).toBeCloseTo(0.25, 10);
    expect(f(3)).toBeCloseTo(Math.exp(3) / (1 + Math.exp(3)) ** 2, 10);
  });

  it('keeps Jeffreys prior invariant: the transformed Beta(1/2, 1/2) equals sqrt(I(theta)) / pi', () => {
    for (const t of [-4, -1, 0, 0.7, 2.5]) {
      expect(betaOnLogit(0.5, 0.5)(t)).toBeCloseTo(jeffreysOnLogit(t), 12);
    }
    expect(jeffreysBernoulli(0.3)).toBeCloseTo(beta(0.5, 0.5).pdf(0.3), 10);
  });

  it('integrates the induced density to 1', () => {
    const xs = grid(-30, 30, 6001);
    expect(trapezoid(xs, xs.map(betaOnLogit(4, 10)))).toBeCloseTo(1, 6);
  });

  it('inverts logit with sigmoid', () => {
    expect(sigmoid(logit(0.37))).toBeCloseTo(0.37, 12);
  });
});

describe('flat prior on the log-odds', () => {
  it('evaluates the binomial kernel stably', () => {
    expect(logitLogLikelihood(0, 3, 5)).toBeCloseTo(5 * Math.log(0.5), 12);
    expect(Number.isFinite(logitLogLikelihood(800, 8, 8))).toBe(true);
  });

  it('converges to the beta function when 0 < x < n and grows linearly otherwise', () => {
    expect(flatLogitArea(6, 8, 12.5)).toBeCloseTo(Math.exp(logBeta(6, 2)), 4);
    const a8 = flatLogitArea(8, 8, 8);
    const a12 = flatLogitArea(8, 8, 12);
    expect(a12 - a8).toBeCloseTo(4, 1);
  });
});

describe('posterior of a normal standard deviation', () => {
  it('reproduces the classical chi-square interval under the reference prior', () => {
    const ss = 1829.2;
    const n = 5;
    const [lo, hi] = sigmaPosterior(ss, n, 1).interval(0.95);
    const chi = chiSquare(n - 1);
    expect(lo).toBeCloseTo(Math.sqrt(ss / chi.quantile(0.975)), 10);
    expect(hi).toBeCloseTo(Math.sqrt(ss / chi.quantile(0.025)), 10);
    expect(sigmaPosterior(ss, n, 2).degrees).toBe(n);
  });

  it('gives a density that integrates to 1', () => {
    const post = sigmaPosterior(1829.2, 5, 1);
    const xs = grid(0.01, 400, 40001);
    expect(
      trapezoid(
        xs,
        xs.map((x) => post.pdf(x)),
      ),
    ).toBeCloseTo(1, 3);
  });
});

describe('eliciting a beta prior', () => {
  it('matches the median and the 90th percentile', () => {
    const steps = elicitBeta(0.3, 0.5, 0.9);
    const last = steps.at(-1);
    expect(last).toBeDefined();
    const d = beta(last?.a ?? 1, last?.b ?? 1);
    expect(d.quantile(0.5)).toBeCloseTo(0.3, 4);
    expect(d.quantile(0.9)).toBeCloseTo(0.5, 3);
  });
});
