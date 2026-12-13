import { describe, expect, it } from 'vitest';
import { fitLogistic } from '../../../src/lib/ml/classifiers.ts';
import type { LabeledPoint } from '../../../src/lib/ml/datasets.ts';
import {
  fitSoftmax,
  geometricMargin,
  linearScore,
  logisticGradient,
  misclassified,
  oneVsOne,
  oneVsOneVotes,
  oneVsRest,
  oneVsRestPredict,
  perceptronEpoch,
  perceptronMistakeBound,
  perceptronUpdate,
  softmax,
  softmaxLoss,
  softmaxPredict,
  trainPerceptron,
} from '../../../src/lib/ml/linear.ts';

const separable: LabeledPoint[] = [
  { x: 2, y: 1, label: 1 },
  { x: 3, y: 2, label: 1 },
  { x: 2.5, y: 3, label: 1 },
  { x: -1, y: -1, label: 0 },
  { x: -2, y: 0, label: 0 },
  { x: -1.5, y: -2, label: 0 },
];

const threeClasses: LabeledPoint[] = [
  ...[
    [-3, 0],
    [-3.5, 0.5],
    [-2.5, -0.5],
  ].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, label: 0 })),
  ...[
    [3, 0],
    [3.5, -0.5],
    [2.5, 0.5],
  ].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, label: 1 })),
  ...[
    [0, 3],
    [0.5, 3.5],
    [-0.5, 2.5],
  ].map(([x, y]) => ({ x: x ?? 0, y: y ?? 0, label: 2 })),
];

describe('perceptron', () => {
  it('updates only on mistakes, by y times the augmented input', () => {
    const first = perceptronUpdate([0, 0, 0], { x: 2, y: 1, label: 1 });
    expect(first.mistake).toBe(true);
    expect(first.w).toEqual([1, 2, 1]);
    const second = perceptronUpdate(first.w, { x: 3, y: 2, label: 1 });
    expect(second.mistake).toBe(false);
    expect(second.w).toEqual([1, 2, 1]);
    const third = perceptronUpdate(first.w, { x: 1, y: 0, label: 0 });
    expect(third.w).toEqual([0, 1, 1]);
  });

  it('records every update of an epoch', () => {
    const result = perceptronEpoch([0, 0, 0], separable);
    expect(result.updates[0]?.index).toBe(0);
    expect(result.updates.every((u) => u.before !== u.after)).toBe(true);
  });

  it('converges on separable data within the mistake bound', () => {
    const result = trainPerceptron(separable, 100);
    expect(result.converged).toBe(true);
    expect(misclassified(result.w, separable)).toEqual([]);
    expect(geometricMargin(result.w, separable)).toBeGreaterThan(0);
    const reference: [number, number, number] = [0, 1, 1];
    expect(result.updates).toBeLessThanOrEqual(perceptronMistakeBound(reference, separable));
  });

  it('does not converge when the classes overlap', () => {
    const xor: LabeledPoint[] = [
      { x: 0, y: 0, label: 0 },
      { x: 1, y: 1, label: 0 },
      { x: 0, y: 1, label: 1 },
      { x: 1, y: 0, label: 1 },
    ];
    expect(trainPerceptron(xor, 50).converged).toBe(false);
    expect(perceptronMistakeBound([0, 1, 1], xor)).toBe(Infinity);
  });

  it('measures the signed distance to the line', () => {
    expect(
      geometricMargin(
        [0, 1, 0],
        [
          { x: 2, y: 5, label: 1 },
          { x: -3, y: 0, label: 0 },
        ],
      ),
    ).toBeCloseTo(2, 12);
    expect(linearScore([1, 2, 3], { x: 1, y: 1 })).toBe(6);
  });
});

describe('softmax', () => {
  it('normalizes and is invariant to adding a constant', () => {
    const p = softmax([1, 2, 3]);
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    expect(p[2]).toBeCloseTo(Math.exp(3) / (Math.exp(1) + Math.exp(2) + Math.exp(3)), 12);
    expect(softmax([1001, 1002, 1003])).toEqual(p.map((v) => expect.closeTo(v, 12)));
  });

  it('reduces to the sigmoid with two classes', () => {
    const [, q] = softmax([0, 1.3]);
    expect(q).toBeCloseTo(1 / (1 + Math.exp(-1.3)), 12);
  });

  it('learns three separated classes', () => {
    const model = fitSoftmax(threeClasses, 3, 500, 0.5);
    expect(threeClasses.every((p) => softmaxPredict(model, p) === p.label)).toBe(true);
    expect(softmaxLoss(model, threeClasses)).toBeLessThan(0.1);
    expect(softmaxLoss(fitSoftmax(threeClasses, 3, 0, 0.5), threeClasses)).toBeCloseTo(
      Math.log(3),
      12,
    );
  });
});

describe('logistic gradient', () => {
  it('starts at the class balance and vanishes far from it on separable data', () => {
    const start = logisticGradient({ w: [0, 0, 0] }, separable);
    expect(start.grad[0]).toBeCloseTo(0, 12);
    const fitted = logisticGradient(fitLogistic(separable, 3000, 1), separable);
    expect(fitted.norm).toBeLessThan(start.norm);
  });
});

describe('multiclass reductions', () => {
  const fit = (binary: LabeledPoint[]) => fitLogistic(binary, 800, 1);

  it('one against the rest trains one model per class', () => {
    const models = oneVsRest(threeClasses, 3, fit);
    expect(models).toHaveLength(3);
    expect(threeClasses.every((p) => oneVsRestPredict(models, p) === p.label)).toBe(true);
  });

  it('one against one trains K(K-1)/2 models and votes', () => {
    const pairs = oneVsOne(threeClasses, 3, fit);
    expect(pairs.map((p) => [p.a, p.b])).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
    ]);
    const result = oneVsOneVotes(pairs, 3, { x: 0, y: 3 });
    expect(result.winner).toBe(2);
    expect(result.votes).toEqual([0, 1, 2]);
  });
});
