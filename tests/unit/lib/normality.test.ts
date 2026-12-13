import { describe, expect, it } from 'vitest';
import { normal } from '../../../src/lib/distributions/index.ts';
import {
  andersonDarlingNormal,
  jarqueBera,
  kolmogorovPValue,
  ksStatistic,
  ksTest,
  lillieforsTest,
  shapiroWilk,
} from '../../../src/lib/inference/normality.ts';
import { Random } from '../../../src/lib/random/index.ts';

const standard = normal(0, 1);

function normalSample(n: number, seed: number): number[] {
  const r = new Random(seed);
  return Array.from({ length: n }, () => r.normal(0, 1));
}

function exponentialSample(n: number, seed: number): number[] {
  const r = new Random(seed);
  return Array.from({ length: n }, () => r.exponential(1));
}

describe('Kolmogorov-Smirnov', () => {
  it('distance of a single point at the median is 1/2', () => {
    expect(ksStatistic([0], (x) => standard.cdf(x))).toBeCloseTo(0.5, 10);
  });

  it('tail probability matches the asymptotic table', () => {
    // The 5 % critical value of sqrt(n) D is about 1.358 for large n.
    expect(kolmogorovPValue(1.358 / Math.sqrt(10000), 10000)).toBeCloseTo(0.05, 2);
  });

  it('accepts normal data and rejects exponential data', () => {
    expect(ksTest(normalSample(200, 3), (x) => standard.cdf(x)).pValue).toBeGreaterThan(0.05);
    expect(ksTest(exponentialSample(200, 3), (x) => standard.cdf(x)).pValue).toBeLessThan(0.001);
  });
});

describe('tests with estimated parameters', () => {
  it('Lilliefors p-value is a valid probability and small for skewed data', () => {
    const r = new Random(11);
    expect(lillieforsTest(exponentialSample(60, 5), r, 300).pValue).toBeLessThan(0.05);
  });

  it('Anderson-Darling and Jarque-Bera separate normal from exponential data', () => {
    expect(andersonDarlingNormal(normalSample(100, 7)).pValue).toBeGreaterThan(0.05);
    expect(andersonDarlingNormal(exponentialSample(100, 7)).pValue).toBeLessThan(0.01);
    expect(jarqueBera(exponentialSample(200, 9)).pValue).toBeLessThan(0.001);
  });

  it('Jarque-Bera uses the plain moment ratios, as R and scipy do', () => {
    // Skewness 1.125 and excess kurtosis 0.598 from moments with divisor n.
    const r = jarqueBera([2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9, 5.8, 1.9, 2.4, 3.1, 7.2]);
    expect(r.statistic).toBeCloseTo(2.709, 3);
    expect(r.pValue).toBeCloseTo(0.258, 3);
  });
});

describe('Shapiro-Wilk', () => {
  it('three equally spaced points give W = 1 and p = 1', () => {
    const r = shapiroWilk([1, 2, 3]);
    expect(r.statistic).toBeCloseTo(1, 10);
    expect(r.pValue).toBeCloseTo(1, 10);
  });

  it('coefficients are antisymmetric with unit norm', () => {
    const { coefficients } = shapiroWilk(normalSample(20, 2));
    expect(coefficients[0]).toBeCloseTo(-(coefficients[19] ?? 0), 10);
    expect(coefficients.reduce((s, a) => s + a * a, 0)).toBeCloseTo(1, 3);
  });

  it('W is near 1 for normal data and low for skewed data', () => {
    const good = shapiroWilk(normalSample(50, 4));
    const bad = shapiroWilk(exponentialSample(50, 4));
    expect(good.statistic).toBeGreaterThan(0.95);
    expect(good.pValue).toBeGreaterThan(0.05);
    expect(bad.pValue).toBeLessThan(0.01);
  });

  it('small samples use Royston small-n branch', () => {
    const r = shapiroWilk([2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9]);
    expect(r.statistic).toBeGreaterThan(0.8);
    expect(r.pValue).toBeGreaterThan(0.1);
  });
});
