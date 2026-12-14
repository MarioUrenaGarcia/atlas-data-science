import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  fitFeatures,
  fitPolynomial,
  knnRegress,
  legendreBasis,
  meanSquaredError,
  predict,
  regressionTree,
  weakFeatureProblem,
  firstFeaturesTestError,
} from '../../../src/lib/ml/regression.ts';
import {
  classificationLoss,
  constantMinimizer,
  empiricalRiskConstant,
  regressionLoss,
} from '../../../src/lib/ml/losses.ts';
import {
  allLabelings,
  finiteClassBound,
  finiteClassSampleSize,
  intervalRealizes,
  noFreeLunchAccuracies,
  rademacherEstimate,
  rademacherSup,
  separatingLine,
  thresholdRealizes,
  thresholdTrial,
  vcBound,
} from '../../../src/lib/ml/theory.ts';
import {
  fitGaussianClasses,
  fitLogistic,
  gaussianPosterior,
  kmeansStep,
  knnClassify,
  logisticLoss,
  logisticProbability,
  propagateLabels,
} from '../../../src/lib/ml/classifiers.ts';
import { twoGaussians } from '../../../src/lib/ml/datasets.ts';

describe('polynomial and feature regression', () => {
  it('Legendre polynomials match their closed forms', () => {
    const t = 0.3;
    const [p0, p1, p2, p3] = legendreBasis(t, 3);
    expect(p0).toBe(1);
    expect(p1).toBeCloseTo(t, 12);
    expect(p2).toBeCloseTo((3 * t * t - 1) / 2, 12);
    expect(p3).toBeCloseTo((5 * t ** 3 - 3 * t) / 2, 12);
  });

  it('recovers an exact cubic and interpolates with degree n - 1', () => {
    const x = [0, 0.2, 0.4, 0.6, 0.8, 1];
    const f = (v: number) => 2 - v + 3 * v ** 3;
    const fit = fitPolynomial(x, x.map(f), 3, [0, 1]);
    expect(predict(fit, 0.5)).toBeCloseTo(f(0.5), 8);
    const noisy = x.map((v, i) => f(v) + (i % 2 === 0 ? 0.1 : -0.1));
    const interpolant = fitPolynomial(x, noisy, 5, [0, 1]);
    expect(meanSquaredError((v) => predict(interpolant, v), x, noisy)).toBeLessThan(1e-12);
  });

  it('ridge shrinks the coefficients but not the intercept', () => {
    const x = [0, 0.25, 0.5, 0.75, 1];
    const y = [1, 2, 3, 4, 5];
    const plain = fitPolynomial(x, y, 1, [0, 1]);
    const ridge = fitPolynomial(x, y, 1, [0, 1], 10);
    expect(Math.abs(ridge.weights[1] ?? 0)).toBeLessThan(Math.abs(plain.weights[1] ?? 0));
    expect(ridge.weights[0]).toBeCloseTo(3, 8);
  });

  it('with more features than points returns the minimum norm interpolant', () => {
    const x = [0.1, 0.5, 0.9];
    const y = [1, -1, 2];
    const features = (v: number) => [1, v, v * v, v ** 3];
    const fit = fitFeatures(x, y, features);
    expect(meanSquaredError((v) => predict(fit, v), x, y)).toBeLessThan(1e-12);
    // Any other interpolant differs by a null space vector and has a larger norm.
    const norm = Math.hypot(...fit.weights);
    const shifted = fitFeatures([...x, 0.3], [...y, predict(fit, 0.3) + 1], features);
    expect(Math.hypot(...shifted.weights)).toBeGreaterThan(norm);
  });

  it('minimum norm least squares on weak features peaks at p = n', () => {
    const random = new Random(7);
    let atThreshold = 0;
    let few = 0;
    let many = 0;
    for (let r = 0; r < 20; r += 1) {
      const problem = weakFeatureProblem(random, 60, 20, 200, 0.5, 0.3);
      few += firstFeaturesTestError(problem, 5).test / 20;
      atThreshold += firstFeaturesTestError(problem, 20).test / 20;
      many += firstFeaturesTestError(problem, 60).test / 20;
    }
    expect(atThreshold).toBeGreaterThan(10 * few);
    expect(atThreshold).toBeGreaterThan(10 * many);
  });

  it('kNN regression averages the nearest responses and trees fit steps', () => {
    const x = [0, 1, 2, 3, 10];
    const y = [0, 2, 4, 6, 100];
    expect(knnRegress(x, y, 2)(0.4)).toBe(1);
    const tree = regressionTree([0, 1, 2, 3], [0, 0, 5, 5], 1);
    expect(tree(0.5)).toBe(0);
    expect(tree(2.5)).toBe(5);
  });
});

describe('losses and empirical risk', () => {
  it('evaluates regression losses and their minimizers', () => {
    expect(regressionLoss('cuadratica', -2)).toBe(4);
    expect(regressionLoss('absoluta', -2)).toBe(2);
    expect(regressionLoss('huber', 0.5)).toBe(0.125);
    expect(regressionLoss('huber', 3)).toBe(2.5);
    const y = [1, 2, 3, 10];
    expect(constantMinimizer('cuadratica', y)).toBe(4);
    expect(constantMinimizer('absoluta', y)).toBe(2.5);
    const huber = constantMinimizer('huber', y);
    expect(huber).toBeGreaterThan(2);
    expect(huber).toBeLessThan(4);
    expect(empiricalRiskConstant('cuadratica', y, 4)).toBe(12.5);
  });

  it('classification surrogates equal 1 at margin zero and bound the 0-1 loss', () => {
    for (const id of ['bisagra', 'logistica', 'exponencial'] as const) {
      expect(classificationLoss(id, 0)).toBeCloseTo(1, 12);
      for (const m of [-2, -0.5, 0.5, 2]) {
        expect(classificationLoss(id, m)).toBeGreaterThanOrEqual(classificationLoss('cero-uno', m));
      }
    }
    expect(classificationLoss('cero-uno', 0)).toBe(1);
    expect(classificationLoss('bisagra', 2)).toBe(0);
  });
});

describe('learning theory', () => {
  const triangle = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ];
  const square = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  it('lines shatter three points in general position but not the XOR labeling of four', () => {
    for (const labels of allLabelings(3)) {
      const line = separatingLine(triangle, labels);
      expect(line).not.toBeNull();
      if (!line) continue;
      triangle.forEach((p, i) => {
        const side = line.normal[0] * p.x + line.normal[1] * p.y > line.offset ? 1 : 0;
        expect(side).toBe(labels[i]);
      });
    }
    expect(separatingLine(square, [1, 0, 1, 0])).toBeNull();
    const realized = allLabelings(4).filter((l) => separatingLine(square, l) !== null).length;
    expect(realized).toBe(14);
  });

  it('three collinear points cannot be shattered by lines', () => {
    const line = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ];
    expect(separatingLine(line, [1, 0, 1])).toBeNull();
    expect(separatingLine(line, [1, 1, 0])).not.toBeNull();
  });

  it('intervals shatter two points, thresholds only one', () => {
    expect(allLabelings(2).every((l) => intervalRealizes([0, 1], l))).toBe(true);
    expect(intervalRealizes([0, 1, 2], [1, 0, 1])).toBe(false);
    expect(thresholdRealizes([0, 1], [1, 0])).toBe(false);
    expect(thresholdRealizes([0, 1], [0, 1])).toBe(true);
  });

  it('computes the Rademacher supremum exactly', () => {
    expect(rademacherSup('umbrales', [1, 1, -1, -1])).toBe(1);
    expect(rademacherSup('umbrales', [1, -1, 1, -1])).toBe(0.5);
    expect(rademacherSup('intervalos', [1, -1, 1, -1])).toBe(0.5);
    expect(rademacherSup('intervalos', [-1, 1, 1, -1])).toBe(1);
    expect(rademacherSup('todas', [1, -1])).toBe(1);
    const random = new Random(3);
    const small = rademacherEstimate('umbrales', 10, 400, random);
    const large = rademacherEstimate('umbrales', 200, 400, random);
    expect(large).toBeLessThan(small);
  });

  it('the consistent threshold learner fails with probability (1 - epsilon)^n', () => {
    const random = new Random(11);
    const n = 20;
    const epsilon = 0.1;
    let failures = 0;
    const trials = 4000;
    for (let t = 0; t < trials; t += 1) {
      if (thresholdTrial(random, n, 0.3).error > epsilon) failures += 1;
    }
    expect(failures / trials).toBeCloseTo((1 - epsilon) ** n, 1);
  });

  it('evaluates the classical bounds', () => {
    expect(finiteClassSampleSize(100, 0.1, 0.05)).toBe(
      Math.ceil((Math.log(100) + Math.log(20)) / 0.1),
    );
    expect(finiteClassBound(1, 2, 2)).toBe(0);
    expect(vcBound(3, 1000, 0.05)).toBeGreaterThan(vcBound(3, 10000, 0.05));
  });

  it('no learner beats chance on average over all targets', () => {
    for (const predictions of [
      [0, 0, 0],
      [1, 0, 1],
    ]) {
      const accuracies = noFreeLunchAccuracies(predictions);
      expect(accuracies).toHaveLength(8);
      expect(accuracies.reduce((s, a) => s + a, 0) / accuracies.length).toBeCloseTo(0.5, 12);
    }
  });
});

describe('simple classifiers', () => {
  it('kNN votes and logistic regression separates two clouds', () => {
    const train = [
      { x: 0, y: 0, label: 0 },
      { x: 0.1, y: 0, label: 0 },
      { x: 1, y: 1, label: 1 },
    ];
    expect(knnClassify(train, 1, { x: 0.9, y: 0.9 })).toBe(1);
    expect(knnClassify(train, 3, { x: 0.9, y: 0.9 })).toBe(0);
    const data = twoGaussians(new Random(5), 200, 4, 0.8);
    const model = fitLogistic(data, 300, 1);
    expect(logisticLoss(model, data)).toBeLessThan(0.2);
    expect(logisticProbability(model, { x: 2, y: 0.7 })).toBeGreaterThan(0.9);
  });

  it('the shared covariance model recovers the Bayes boundary', () => {
    const data = twoGaussians(new Random(9), 2000, 2, 1);
    const model = fitGaussianClasses(data);
    expect(model.means[1].x).toBeCloseTo(1, 1);
    expect(model.covariance[0]).toBeCloseTo(1, 1);
    expect(gaussianPosterior(model, { x: 0, y: 0 })).toBeCloseTo(0.5, 1);
  });

  it('k-means lowers the inertia and label propagation fills unlabeled points', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0.2, y: 0 },
      { x: 5, y: 5 },
      { x: 5.2, y: 5 },
    ];
    const first = kmeansStep(points, [
      { x: 0, y: 0 },
      { x: 0.2, y: 0 },
    ]);
    const second = kmeansStep(points, first.centers);
    expect(second.inertia).toBeLessThanOrEqual(first.inertia);
    expect(second.assignment).toEqual([0, 0, 1, 1]);
    let scores = [1, 0.5, 0, 0.5];
    const fixed = [true, false, true, false];
    for (let i = 0; i < 30; i += 1) scores = propagateLabels(points, scores, fixed, 0.5);
    expect(scores[1]).toBeGreaterThan(0.9);
    expect(scores[3]).toBeLessThan(0.1);
  });
});
