import { describe, expect, it } from 'vitest';
import {
  buildKdTree,
  distance,
  kdNearest,
  kdNodes,
  knnVote,
  leaveOneOutErrors,
  lshCode,
  lshQuery,
  nearestNeighbors,
  trainingError,
} from '../../../src/lib/ml/instance.ts';
import {
  bayesErrorOnGrid,
  bernoulliFeatureProbabilities,
  bernoulliLogScores,
  fitGaussianClassifier,
  gaussianPosteriors,
  multinomialLogScores,
  multinomialWordProbabilities,
  normalizeLogScores,
} from '../../../src/lib/ml/naiveBayes.ts';
import { Random } from '../../../src/lib/random/index.ts';

const square = [
  { x: 0, y: 0, label: 0 },
  { x: 1, y: 0, label: 0 },
  { x: 0, y: 1, label: 1 },
  { x: 5, y: 5, label: 1 },
  { x: 6, y: 5, label: 1 },
];

describe('instance-based methods', () => {
  it('computes Minkowski distances', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 3, y: 4 };
    expect(distance('euclidiana', a, b)).toBeCloseTo(5, 12);
    expect(distance('manhattan', a, b)).toBe(7);
    expect(distance('chebyshev', a, b)).toBe(4);
  });

  it('finds the nearest neighbors in order', () => {
    const n = nearestNeighbors(square, { x: 0.2, y: 0.1 }, 3);
    expect(n.map((v) => v.index)).toEqual([0, 1, 2]);
  });

  it('votes among neighbors', () => {
    expect(knnVote(square, { x: 0.4, y: 0.1 }, 3, 2).winner).toBe(0);
    expect(knnVote(square, { x: 5.5, y: 5 }, 1, 2).winner).toBe(1);
  });

  it('has zero training error with k = 1 on distinct points', () => {
    expect(trainingError(square, 1, 2)).toBe(0);
    expect(leaveOneOutErrors(square, [1], 2)[0]).toBeGreaterThan(0);
  });

  it('KD tree search returns the exact nearest neighbor and prunes', () => {
    const random = new Random(3);
    const pts = Array.from({ length: 200 }, () => ({
      x: random.uniform(0, 10),
      y: random.uniform(0, 10),
    }));
    const root = buildKdTree(pts, [0, 10, 0, 10]);
    expect(kdNodes(root)).toHaveLength(200);
    for (let t = 0; t < 20; t += 1) {
      const q = { x: random.uniform(0, 10), y: random.uniform(0, 10) };
      const steps = kdNearest(pts, root, q);
      const exact = nearestNeighbors(pts, q, 1)[0]?.index;
      expect(steps[steps.length - 1]?.best).toBe(exact);
      expect(steps.length).toBeLessThan(200);
    }
  });

  it('LSH codes depend on the side of each line and find candidates', () => {
    const center = { x: 0, y: 0 };
    expect(lshCode({ x: 1, y: 0 }, center, [0])).toBe('1');
    expect(lshCode({ x: -1, y: 0 }, center, [0])).toBe('0');
    const res = lshQuery(square, { x: 0.1, y: 0.1 }, { x: 2, y: 2 }, [[Math.PI / 4]]);
    expect(res.candidates.length).toBeGreaterThan(0);
    expect(res.answer).toBe(0);
  });
});

describe('naive Bayes and Gaussian classifiers', () => {
  it('applies Laplace smoothing to word probabilities', () => {
    const p = multinomialWordProbabilities([3, 0, 1], 1);
    expect(p[0]).toBeCloseTo(4 / 7, 12);
    expect(p[1]).toBeCloseTo(1 / 7, 12);
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    expect(multinomialWordProbabilities([3, 0, 1], 0)[1]).toBe(0);
  });

  it('scores documents with the multinomial model', () => {
    const probs = [
      [0.7, 0.3],
      [0.2, 0.8],
    ];
    const post = normalizeLogScores(multinomialLogScores([2, 0], probs, [0.5, 0.5]));
    expect(post[0]).toBeCloseTo(0.49 / (0.49 + 0.04), 10);
  });

  it('counts absent features in the Bernoulli model', () => {
    const q = bernoulliFeatureProbabilities([8, 2], 10, 1);
    expect(q[0]).toBeCloseTo(9 / 12, 12);
    const scores = bernoulliLogScores([true, false], [q, [0.5, 0.5]], [0.5, 0.5]);
    expect(scores[0]).toBeCloseTo(Math.log(0.5) + Math.log(0.75) + Math.log(0.75), 12);
  });

  it('fits LDA, QDA and naive covariances', () => {
    const random = new Random(5);
    const data = Array.from({ length: 400 }, (_, i) => ({
      x: random.normal(i % 2 === 0 ? -1 : 1, 1),
      y: random.normal(0, i % 2 === 0 ? 1 : 2),
      label: i % 2,
    }));
    const qda = fitGaussianClassifier(data, 2, 'separada');
    const nb = fitGaussianClassifier(data, 2, 'diagonal');
    const lda = fitGaussianClassifier(data, 2, 'compartida');
    expect(qda[1]?.covariance[2]).toBeGreaterThan(3);
    expect(nb[0]?.covariance[1]).toBe(0);
    expect(lda[0]?.covariance).toEqual(lda[1]?.covariance);
  });

  it('computes Bayes posteriors and error', () => {
    const classes = [
      { mean: { x: -1, y: 0 }, covariance: [1, 0, 1] as [number, number, number], prior: 0.5 },
      { mean: { x: 1, y: 0 }, covariance: [1, 0, 1] as [number, number, number], prior: 0.5 },
    ];
    expect(gaussianPosteriors(classes, { x: 0, y: 0 })[0]).toBeCloseTo(0.5, 12);
    // Error of two unit normals one unit from the midpoint: Phi(-1) = 0.1587.
    expect(bayesErrorOnGrid(classes, [-8, 8, -8, 8], 320)).toBeCloseTo(0.1587, 3);
  });
});
