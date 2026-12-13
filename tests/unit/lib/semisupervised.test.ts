import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  accuracyOf,
  coTrainingRound,
  fitGaussian1d,
  logistic,
  combineVotes,
  initialLabeled,
  initialScores,
  knnProbability,
  labelingStats,
  LABELING_FUNCTIONS,
  logOddsWeight,
  makeDataset,
  maxChange,
  nextQuery,
  propagateOnce,
  selfTrainingRound,
  similarityGraph,
  type ClassPoint,
  type MaybeLabel,
} from '../../../src/lib/ml/semisupervised.ts';

describe('datasets', () => {
  it('splits points evenly between classes and is reproducible by seed', () => {
    const a = makeDataset('lunas', 40, 0.1, new Random(7));
    const b = makeDataset('lunas', 40, 0.1, new Random(7));
    expect(a).toEqual(b);
    expect(a.filter((p) => p.label === 1)).toHaveLength(20);
  });
});

describe('weighted nearest neighbors', () => {
  const train: ClassPoint[] = [
    { x: 0, y: 0, label: 0 },
    { x: 2, y: 0, label: 1 },
  ];
  it('gives the class of a coincident point almost surely and 0.5 midway', () => {
    expect(knnProbability(train, 2, 0, 2)).toBeGreaterThan(0.97);
    expect(knnProbability(train, 1, 0, 2)).toBeCloseTo(0.5, 12);
    expect(knnProbability([], 1, 1, 3)).toBe(0.5);
  });
  it('separates two well separated clouds', () => {
    const points = makeDataset('manchas', 200, 0, new Random(3));
    const acc = accuracyOf(points, (p) => knnProbability(points, p.x, p.y, 5));
    expect(acc).toBeGreaterThan(0.9);
  });
});

describe('self-training', () => {
  it('only adds points above the confidence threshold and at most perRound', () => {
    const points = makeDataset('manchas', 60, 0, new Random(5));
    const labels: MaybeLabel[] = points.map(() => null);
    for (const i of initialLabeled(points, 2, new Random(1))) labels[i] = points[i]?.label ?? null;
    const round = selfTrainingRound(points, labels, 3, 0.9, 4);
    expect(round.added.length).toBeLessThanOrEqual(4);
    expect(round.labels.filter((l) => l !== null)).toHaveLength(4 + round.added.length);
  });
});

describe('label propagation', () => {
  it('converges along a chain to the nearest labeled end', () => {
    const points = Array.from({ length: 7 }, (_, i) => ({ x: i, y: 0 }));
    const graph = similarityGraph(points, 1, 1);
    const labels: MaybeLabel[] = [0, null, null, null, null, null, 1];
    let scores = initialScores(labels);
    for (let i = 0; i < 500; i += 1) scores = propagateOnce(graph, scores, labels);
    // On a path the harmonic solution is linear between the clamped ends.
    scores.forEach((s, i) => expect(s).toBeCloseTo(i / 6, 4));
    expect(maxChange(scores, propagateOnce(graph, scores, labels))).toBeLessThan(1e-6);
  });
});

describe('co-training', () => {
  it('labels one point per view each round', () => {
    const points = makeDataset('diagonal', 40, 0, new Random(2));
    const labels: MaybeLabel[] = points.map(() => null);
    for (const i of initialLabeled(points, 1, new Random(4))) labels[i] = points[i]?.label ?? null;
    const round = coTrainingRound(points, labels);
    expect(round.byX).not.toBeNull();
    expect(round.byY).not.toBeNull();
    expect(round.byX).not.toBe(round.byY);
    expect(round.labels.filter((l) => l !== null)).toHaveLength(4);
  });
});

describe('one-dimensional Gaussian classifier', () => {
  it('puts the boundary midway between the class means', () => {
    const model = fitGaussian1d([
      { v: -2, label: 0 },
      { v: 0, label: 0 },
      { v: 2, label: 1 },
      { v: 4, label: 1 },
    ]);
    expect(model.boundary).toBeCloseTo(1, 12);
    expect(model.variance).toBeCloseTo(2, 12);
    expect(model.logOdds(1)).toBeCloseTo(0, 12);
    expect(model.logOdds(3)).toBeCloseTo(4, 12);
    expect(logistic(0)).toBe(0.5);
  });
});

describe('active learning', () => {
  it('uncertainty sampling queries the point closest to the decision boundary', () => {
    const points: ClassPoint[] = [
      { x: -2, y: 0, label: 0 },
      { x: 2, y: 0, label: 1 },
      { x: 0.1, y: 0, label: 1 },
      { x: -1.5, y: 0, label: 0 },
    ];
    expect(nextQuery(points, new Set([0, 1]), 2, 'incertidumbre', new Random(1))).toBe(2);
  });
});

describe('weak supervision', () => {
  it('computes coverage and accuracy and combines votes', () => {
    const points = makeDataset('manchas', 400, 0, new Random(9));
    const broad = labelingStats(points, LABELING_FUNCTIONS[3]!);
    expect(broad.coverage).toBe(1);
    const precise = labelingStats(points, LABELING_FUNCTIONS[0]!);
    expect(precise.coverage).toBeLessThan(1);
    expect(precise.accuracy).toBeGreaterThan(broad.accuracy);
    expect(combineVotes([1, null, 0, 1], null)).toBe(1);
    expect(combineVotes([1, 0], null)).toBeNull();
    expect(combineVotes([1, 0], [2, 1])).toBe(1);
    expect(logOddsWeight(0.5)).toBeCloseTo(0, 12);
    expect(logOddsWeight(0.9)).toBeCloseTo(Math.log(9), 12);
  });
});
