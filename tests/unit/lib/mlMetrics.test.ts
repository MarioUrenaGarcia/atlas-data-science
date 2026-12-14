import { describe, expect, it } from 'vitest';
import {
  accuracy,
  auc,
  averagePrecision,
  brierScore,
  cohenKappa,
  confusionAt,
  costThreshold,
  dcg,
  expectedCost,
  fBeta,
  gainCurve,
  isotonicRegression,
  logLoss,
  matthews,
  multiclassAverages,
  ndcg,
  plattScaling,
  precision,
  rankedAveragePrecision,
  recall,
  reciprocalRank,
  regressionMetrics,
  reliabilityBins,
  rocCurve,
  specificity,
  trapezoidArea,
} from '../../../src/lib/ml/metrics.ts';
import * as v from '../../../src/lib/ml/validation.ts';
import { huberLine } from '../../../src/lib/ml/regression.ts';
import { Random } from '../../../src/lib/random/index.ts';

describe('confusion matrix metrics', () => {
  const c = { tp: 40, fp: 10, tn: 45, fn: 5 };

  it('computes the basic rates', () => {
    expect(accuracy(c)).toBeCloseTo(0.85, 12);
    expect(precision(c)).toBeCloseTo(0.8, 12);
    expect(recall(c)).toBeCloseTo(40 / 45, 12);
    expect(specificity(c)).toBeCloseTo(45 / 55, 12);
    expect(fBeta(c)).toBeCloseTo((2 * 0.8 * (40 / 45)) / (0.8 + 40 / 45), 12);
  });

  it('weighs recall more with beta above one', () => {
    expect(fBeta(c, 2)).toBeGreaterThan(fBeta(c, 1));
    expect(fBeta(c, 0.5)).toBeLessThan(fBeta(c, 1));
  });

  it('computes MCC and kappa', () => {
    const mcc = (40 * 45 - 10 * 5) / Math.sqrt(50 * 45 * 55 * 50);
    expect(matthews(c)).toBeCloseTo(mcc, 12);
    const po = 0.85;
    const pe = (50 * 45 + 50 * 55) / 10000;
    expect(cohenKappa(c)).toBeCloseTo((po - pe) / (1 - pe), 12);
  });

  it('counts predictions at a threshold', () => {
    expect(confusionAt([0.9, 0.6, 0.4, 0.2], [1, 0, 1, 0], 0.5)).toEqual({
      tp: 1,
      fp: 1,
      tn: 1,
      fn: 1,
    });
  });
});

describe('curves and areas', () => {
  const scores = [0.9, 0.8, 0.7, 0.6, 0.55, 0.4, 0.3, 0.1];
  const labels = [1, 1, 0, 1, 0, 1, 0, 0];

  it('AUC equals the trapezoidal area under the ROC curve', () => {
    const roc = rocCurve(scores, labels);
    expect(roc[0]).toMatchObject({ x: 0, y: 0 });
    expect(roc[roc.length - 1]).toMatchObject({ x: 1, y: 1 });
    expect(auc(scores, labels)).toBeCloseTo(trapezoidArea(roc), 12);
    expect(auc(scores, labels)).toBeCloseTo(13 / 16, 12);
  });

  it('average precision of a perfect ranking is one', () => {
    expect(averagePrecision([0.9, 0.8, 0.2, 0.1], [1, 1, 0, 0])).toBeCloseTo(1, 12);
    expect(averagePrecision(scores, labels)).toBeCloseTo((1 + 1 + 0.75 + 4 / 6) / 4, 12);
  });

  it('gain curve reaches one at the end', () => {
    const gain = gainCurve(scores, labels);
    expect(gain[gain.length - 1]).toEqual({ x: 1, y: 1 });
    expect(gain[2]?.y).toBeCloseTo(0.5, 12);
  });
});

describe('probabilistic metrics and calibration', () => {
  it('log loss and Brier score', () => {
    expect(logLoss([0.8, 0.3], [1, 0])).toBeCloseTo(-(Math.log(0.8) + Math.log(0.7)) / 2, 12);
    expect(brierScore([0.8, 0.3], [1, 0])).toBeCloseTo((0.04 + 0.09) / 2, 12);
  });

  it('reliability bins average predictions and outcomes', () => {
    const bins = reliabilityBins([0.05, 0.15, 0.95, 0.85], [0, 0, 1, 0], 2);
    expect(bins[0]).toMatchObject({ count: 2, observed: 0 });
    expect(bins[1]?.meanPredicted).toBeCloseTo(0.9, 12);
    expect(bins[1]?.observed).toBeCloseTo(0.5, 12);
  });

  it('Platt scaling recovers a logistic link', () => {
    const scores: number[] = [];
    const labels: number[] = [];
    for (let i = 0; i < 400; i += 1) {
      const s = -4 + (8 * i) / 399;
      scores.push(s);
      // Deterministic labels whose frequency follows 1 / (1 + exp(-2 s)).
      labels.push((i * 0.6180339887) % 1 < 1 / (1 + Math.exp(-2 * s)) ? 1 : 0);
    }
    const fit = plattScaling(scores, labels);
    expect(fit.a).toBeCloseTo(-2, 0);
    expect(fit.map(0)).toBeCloseTo(0.5, 1);
  });

  it('isotonic regression is nondecreasing and pools violators', () => {
    const iso = isotonicRegression([1, 2, 3, 4], [0, 1, 0, 1]);
    expect(iso.steps.map((s) => s.value)).toEqual([0, 0.5, 1]);
    expect(iso.map(2.5)).toBe(0.5);
  });
});

describe('regression, ranking and cost', () => {
  it('regression metrics', () => {
    const m = regressionMetrics([3, 5, 7], [2, 5, 9]);
    expect(m.mae).toBeCloseTo(1, 12);
    expect(m.mse).toBeCloseTo(5 / 3, 12);
    expect(m.rmse).toBeCloseTo(Math.sqrt(5 / 3), 12);
    expect(m.r2).toBeCloseTo(1 - 5 / 8, 12);
    expect(m.mape).toBeCloseTo((100 * (1 / 3 + 0 + 2 / 7)) / 3, 12);
  });

  it('ranking metrics', () => {
    expect(dcg([3, 2, 0])).toBeCloseTo(7 + 3 / Math.log2(3), 12);
    expect(ndcg([3, 2, 1])).toBe(1);
    expect(ndcg([0, 1, 3])).toBeLessThan(1);
    expect(rankedAveragePrecision([1, 0, 1])).toBeCloseTo((1 + 2 / 3) / 2, 12);
    expect(reciprocalRank([0, 0, 1])).toBeCloseTo(1 / 3, 12);
  });

  it('cost threshold and expected cost', () => {
    expect(costThreshold(1, 9)).toBeCloseTo(0.1, 12);
    expect(expectedCost({ tp: 5, fp: 2, tn: 10, fn: 3 }, 1, 9)).toBeCloseTo(29 / 20, 12);
  });

  it('macro, micro and weighted averages', () => {
    const avg = multiclassAverages([
      [8, 2],
      [1, 9],
    ]);
    expect(avg.microF1).toBeCloseTo(17 / 20, 12);
    expect(avg.macroF1).toBeCloseTo(((avg.f1[0] ?? 0) + (avg.f1[1] ?? 0)) / 2, 12);
    expect(avg.weightedF1).toBeCloseTo(avg.macroF1, 12);
  });
});

describe('validation and search', () => {
  it('k-fold assigns balanced folds and stratification keeps proportions', () => {
    const folds = v.kFoldAssignment(23, 5, new Random(1));
    const sizes = [0, 1, 2, 3, 4].map((f) => folds.filter((x) => x === f).length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    const labels = Array.from({ length: 50 }, (_, i) => (i < 10 ? 1 : 0));
    const strat = v.stratifiedAssignment(labels, 5, new Random(2));
    for (let f = 0; f < 5; f += 1)
      expect(labels.filter((l, i) => l === 1 && strat[i] === f)).toHaveLength(2);
    const groups = [1, 1, 2, 2, 3, 3, 4];
    const g = v.groupAssignment(groups, 2, new Random(3));
    expect(g[0]).toBe(g[1]);
    expect(g[2]).toBe(g[3]);
    const split = v.holdout(10, 0.3, new Random(4));
    expect(split.test).toHaveLength(3);
    expect(new Set([...split.test, ...split.train]).size).toBe(10);
  });

  it('McNemar and paired t', () => {
    const m = v.mcnemar(20, 8);
    expect(m.statistic).toBeCloseTo(121 / 28, 12);
    expect(m.pValue).toBeGreaterThan(0.03);
    expect(m.pValue).toBeLessThan(0.05);
    const t = v.pairedT([0.02, 0.01, 0.03, 0.02, 0.02]);
    expect(t.mean).toBeCloseTo(0.02, 12);
    expect(t.df).toBe(4);
  });

  it('the Gaussian process interpolates and expected improvement favors uncertainty', () => {
    const gp = v.gaussianProcess1d([0, 1, 2], [1, 0, 1], 0.7);
    expect(gp.mean(1)).toBeCloseTo(0, 3);
    expect(gp.sd(1)).toBeLessThan(0.01);
    expect(gp.sd(5)).toBeGreaterThan(0.9);
    expect(v.expectedImprovement(0, 1, 0)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 12);
    expect(v.expectedImprovement(1, 0, 0)).toBe(0);
  });

  it('successive halving keeps the best and multiplies the budget', () => {
    const rounds = v.successiveHalving(9, 1, 3, (c, b) => c + 10 / b);
    expect(rounds.map((r) => r.survivors.length)).toEqual([9, 3, 1]);
    expect(rounds.map((r) => r.budget)).toEqual([1, 3, 9]);
    expect(rounds[2]?.survivors).toEqual([0]);
  });
});

describe('Huber line', () => {
  it('matches least squares without outliers and resists one', () => {
    const x = [0, 1, 2, 3, 4, 5];
    const clean = x.map((v) => 1 + 2 * v);
    const fit = huberLine(x, clean, 1);
    expect(fit.slope).toBeCloseTo(2, 8);
    const dirty = [...clean.slice(0, 5), 60];
    expect(huberLine(x, dirty, 1).slope).toBeLessThan(3);
  });
});
