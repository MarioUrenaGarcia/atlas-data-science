import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  antitheticEstimate,
  antitheticVariance,
  blackScholesCall,
  controlEstimate,
  controlVariance,
  exactMoments,
  integrand,
  optimalControl,
  plainEstimate,
  plainVariance,
  sampleVariance,
  stratifiedEstimate,
  stratifiedVariance,
  stratumVariances,
} from '../../../src/lib/stochastic/varianceReduction.ts';

const E = Math.E;

describe('exact variances for e^U', () => {
  const item = integrand('exponencial');
  const moments = exactMoments(item);

  it('matches the closed forms', () => {
    // Var(e^U) = (e^2 - 1)/2 - (e - 1)^2.
    expect(moments.plain).toBeCloseTo((E * E - 1) / 2 - (E - 1) ** 2, 7);
    // Cov(e^U, e^{1-U}) = e - (e - 1)^2.
    expect(moments.antitheticCov).toBeCloseTo(E - (E - 1) ** 2, 7);
    // Cov(e^U, U) = 1 - (e - 1)/2 and Var(U) = 1/12.
    expect(moments.controlCov).toBeCloseTo(1 - (E - 1) / 2, 7);
    expect(moments.controlVar).toBeCloseTo(1 / 12, 7);
  });

  it('gives the classical reductions', () => {
    expect(plainVariance(moments, 1)).toBeCloseTo(0.242, 3);
    // Two evaluations: antithetic pair variance 0.0039 against 0.121 for two plain draws.
    expect(antitheticVariance(moments, 2)).toBeCloseTo(0.00392, 4);
    expect(optimalControl(moments)).toBeCloseTo(-1.6903, 3);
    expect(controlVariance(moments, 1)).toBeCloseTo(0.00394, 4);
  });

  it('agrees with simulated estimators', () => {
    const random = new Random(9);
    const reps = 4000;
    const n = 10;
    const plain: number[] = [];
    const anti: number[] = [];
    const control: number[] = [];
    for (let r = 0; r < reps; r += 1) {
      plain.push(plainEstimate(item, n, random).estimate);
      anti.push(antitheticEstimate(item, n, random).estimate);
      control.push(controlEstimate(item, n, random, optimalControl(moments)).estimate);
    }
    expect(sampleVariance(plain) / plainVariance(moments, n)).toBeCloseTo(1, 1);
    expect(sampleVariance(anti) / antitheticVariance(moments, n)).toBeCloseTo(1, 1);
    expect(sampleVariance(control) / controlVariance(moments, n)).toBeCloseTo(1, 1);
  });
});

describe('stratified sampling', () => {
  it('gives the plain variance with one stratum and less with more', () => {
    const item = integrand('cuarto-de-circulo');
    const moments = exactMoments(item);
    const one = stratifiedVariance(stratumVariances(item, 1), 20);
    expect(one).toBeCloseTo(plainVariance(moments, 20), 6);
    const ten = stratifiedVariance(stratumVariances(item, 10), 2);
    expect(ten).toBeLessThan(one / 10);
  });

  it('matches the simulated variance', () => {
    const item = integrand('logaritmo');
    const random = new Random(4);
    const values = Array.from(
      { length: 4000 },
      () => stratifiedEstimate(item, 5, 2, random).estimate,
    );
    const exact = stratifiedVariance(stratumVariances(item, 5), 2);
    expect(sampleVariance(values) / exact).toBeCloseTo(1, 1);
  });
});

describe('integrands', () => {
  it('have the stated exact values', () => {
    expect(exactMoments(integrand('simetrica')).antitheticCov).toBeCloseTo(
      exactMoments(integrand('simetrica')).plain,
      8,
    );
    expect(blackScholesCall(100, 100, 0, 0.2, 1)).toBeCloseTo(7.9656, 3);
    const option = integrand('opcion');
    const random = new Random(12);
    const estimate = plainEstimate(option, 200000, random).estimate;
    expect(estimate).toBeCloseTo(option.exact, 0);
    const control = integrand('opcion').control;
    expect(plainEstimate({ ...option, f: control.g }, 200000, random).estimate).toBeCloseTo(
      control.mean,
      0,
    );
  });
});
