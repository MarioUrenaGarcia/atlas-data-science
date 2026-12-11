import { describe, expect, it } from 'vitest';
import {
  bartlettTest,
  binomialTrinity,
  chiSquareGoodnessOfFit,
  chiSquareIndependence,
  cohenD,
  fisherExact,
  fTest,
  leveneTest,
  mcnemar,
  oneWayAnova,
  proportionTest,
  tostOne,
  tTestOne,
  tTestPaired,
  tTestTwo,
  tTestWelch,
  tTwoSamplePower,
  tTwoSampleSize,
  zPower,
  zTest,
} from '../../../src/lib/inference/tests.ts';

describe('mean tests', () => {
  it('one-sample t matches the hand computation', () => {
    const r = tTestOne([1, 2, 3, 4, 5], 2);
    expect(r.statistic).toBeCloseTo(Math.SQRT2, 6);
    expect(r.degrees).toBe(4);
    expect(r.pValue).toBeCloseTo(0.2302, 3);
  });

  it('z test one-sided p-values add to one', () => {
    const a = zTest([10, 12, 11], 10, 2, 'mayor');
    const b = zTest([10, 12, 11], 10, 2, 'menor');
    expect(a.pValue + b.pValue).toBeCloseTo(1, 10);
  });

  it('paired t equals the one-sample t on differences', () => {
    const x = [5, 7, 6, 9];
    const y = [4, 5, 6, 6];
    expect(tTestPaired(x, y).statistic).toBeCloseTo(tTestOne([1, 2, 0, 3], 0).statistic, 10);
  });

  it('pooled and Welch agree with equal sizes and variances', () => {
    const x = [1, 2, 3, 4, 5];
    const y = [3, 4, 5, 6, 7];
    expect(tTestTwo(x, y).statistic).toBeCloseTo(tTestWelch(x, y).statistic, 10);
    expect(tTestTwo(x, y).statistic).toBeCloseTo(-2, 10);
  });
});

describe('categorical tests', () => {
  it('proportion test', () => {
    const r = proportionTest(60, 100, 0.5);
    expect(r.statistic).toBeCloseTo(2, 10);
    expect(r.pValue).toBeCloseTo(0.0455, 3);
  });

  it('goodness of fit for a fair die', () => {
    const r = chiSquareGoodnessOfFit(
      [10, 10, 10, 10, 10, 10],
      [1, 1, 1, 1, 1, 1].map((v) => v / 6),
    );
    expect(r.statistic).toBeCloseTo(0, 10);
    expect(r.degrees).toBe(5);
  });

  it('independence on a 2 x 2 table', () => {
    const r = chiSquareIndependence([
      [10, 20],
      [20, 10],
    ]);
    expect(r.statistic).toBeCloseTo(20 / 3, 6);
    expect(r.pValue).toBeCloseTo(0.00982, 4);
  });

  it('Fisher exact test on the tea tasting table', () => {
    expect(
      fisherExact([
        [3, 1],
        [1, 3],
      ]).pValue,
    ).toBeCloseTo(0.4857, 4);
  });

  it('McNemar', () => {
    const r = mcnemar(10, 4);
    expect(r.statistic).toBeCloseTo(36 / 14, 10);
    expect(r.pValue).toBeCloseTo(0.1088, 3);
  });
});

describe('variance tests', () => {
  const a = [4.1, 5.2, 3.9, 6.0, 5.5, 4.8];
  const b = [4.9, 5.0, 5.1, 4.8, 5.2, 5.0];

  it('F, Levene and Bartlett detect different spreads', () => {
    expect(fTest(a, b).pValue).toBeLessThan(0.01);
    expect(bartlettTest([a, b]).pValue).toBeLessThan(0.01);
    expect(leveneTest([a, b]).pValue).toBeLessThan(0.05);
  });

  it('ANOVA gives F = t^2 for two groups', () => {
    const t = tTestTwo(a, b).statistic;
    expect(oneWayAnova([a, b]).statistic).toBeCloseTo(t * t, 8);
  });
});

describe('equivalence, effect size and power', () => {
  it('TOST declares equivalence when the mean is near mu0 and the margin is wide', () => {
    const data = [9.9, 10.1, 10.0, 10.2, 9.8, 10.0, 10.1, 9.9];
    expect(tostOne(data, 10, 0.5).pValue).toBeLessThan(0.01);
    expect(tostOne(data, 10, 0.01).pValue).toBeGreaterThan(0.3);
  });

  it("Cohen's d and Hedges' g", () => {
    const { d, g } = cohenD([1, 2, 3, 4, 5], [3, 4, 5, 6, 7]);
    expect(d).toBeCloseTo(-2 / Math.sqrt(2.5), 10);
    expect(Math.abs(g)).toBeLessThan(Math.abs(d));
  });

  it('z power and t sample size match standard values', () => {
    expect(zPower(0.5, 32, 0.05)).toBeCloseTo(0.807, 2);
    expect(tTwoSampleSize(0.5, 0.8, 0.05)).toBe(64);
    expect(tTwoSamplePower(0.5, 64, 0.05)).toBeGreaterThan(0.8);
  });
});

describe('likelihood ratio, Wald and score', () => {
  it('agree near the estimate and order as expected far from it', () => {
    const near = binomialTrinity(30, 100, 0.31);
    expect(near.lr).toBeCloseTo(near.score, 2);
    const far = binomialTrinity(3, 20, 0.5);
    expect(far.score).toBeCloseTo(0.35 ** 2 / (0.25 / 20), 10);
    expect(far.wald).toBeGreaterThan(far.score);
  });
});
