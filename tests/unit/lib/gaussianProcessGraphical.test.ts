import { describe, expect, it } from 'vitest';
import {
  gpClassification,
  gpRegression,
  gram,
  kernel,
  linspace,
  posteriorCovariance,
  sampleFunctions,
  sparseGpRegression,
} from '../../../src/lib/ml/gaussianProcess.ts';
import {
  allAssignments,
  beliefPropagation,
  crfMarginals,
  crfViterbi,
  dSeparation,
  jointProbability,
  mrfExact,
  posteriorMarginals,
  SPRINKLER,
  variableElimination,
  type PairwiseMrf,
} from '../../../src/lib/ml/graphical.ts';
import { Random } from '../../../src/lib/random/index.ts';

describe('Gaussian process covariance functions', () => {
  it('every kernel gives a symmetric matrix with the variance on the diagonal', () => {
    const xs = [-1, 0, 0.5, 2];
    for (const id of ['rbf', 'matern32', 'matern52', 'periodica', 'racional'] as const) {
      const K = gram(kernel(id, { lengthScale: 0.7, variance: 2, period: 1.5, alpha: 2 }), xs, xs);
      K.forEach((row, i) => {
        expect(row[i]).toBeCloseTo(2, 12);
        row.forEach((v, j) => expect(v).toBeCloseTo(K[j]?.[i] ?? NaN, 12));
      });
    }
  });
  it('the periodic kernel repeats with its period', () => {
    const k = kernel('periodica', { lengthScale: 1, variance: 1, period: 2 });
    expect(k(0.3, 2.3)).toBeCloseTo(1, 12);
  });
});

describe('Gaussian process regression', () => {
  const k = kernel('rbf', { lengthScale: 1, variance: 1 });
  const xs = [-2, 0, 1.5];
  const ys = xs.map(Math.sin);
  it('interpolates the data and shrinks the variance to the noise at the inputs', () => {
    const post = gpRegression(k, xs, ys, xs, 1e-4);
    post.mean.forEach((m, i) => expect(m).toBeCloseTo(ys[i] ?? NaN, 3));
    post.variance.forEach((v) => expect(v).toBeLessThan(1e-3));
  });
  it('returns to the prior far from the data', () => {
    const post = gpRegression(k, xs, ys, [20], 0.01);
    expect(post.mean[0]).toBeCloseTo(0, 6);
    expect(post.variance[0]).toBeCloseTo(1, 6);
  });
  it('the posterior covariance diagonal equals the posterior variance', () => {
    const grid = linspace(-3, 3, 6);
    const cov = posteriorCovariance(k, xs, grid, 0.01);
    const post = gpRegression(k, xs, ys, grid, 0.01);
    cov.forEach((row, i) => expect(row[i]).toBeCloseTo(post.variance[i] ?? NaN, 8));
  });
  it('samples are reproducible with a seed', () => {
    const grid = linspace(-1, 1, 4);
    const draw = () =>
      sampleFunctions(
        new Random(5),
        grid.map(() => 0),
        gram(k, grid, grid),
        2,
      );
    expect(draw()).toEqual(draw());
  });
  it('the sparse approximation with inducing points at the data matches the exact mean', () => {
    const exact = gpRegression(k, xs, ys, [0.7], 0.05);
    const sparse = sparseGpRegression(k, xs, ys, xs, [0.7], 0.05);
    expect(sparse.mean[0]).toBeCloseTo(exact.mean[0] ?? NaN, 6);
    expect(sparse.variance[0]).toBeCloseTo(exact.variance[0] ?? NaN, 6);
  });
});

describe('Gaussian process classification', () => {
  it('separable labels give probabilities on the right side of 1/2', () => {
    const k = kernel('rbf', { lengthScale: 1, variance: 4 });
    const out = gpClassification(k, [-3, -2, -1, 1, 2, 3], [-1, -1, -1, 1, 1, 1], [-3, 0, 3]);
    expect(out.probability[0]).toBeLessThan(0.5);
    expect(out.probability[1]).toBeCloseTo(0.5, 6);
    expect(out.probability[2]).toBeGreaterThan(0.5);
  });
});

describe('Bayesian networks and variable elimination', () => {
  it('the joint distribution sums to 1', () => {
    const total = allAssignments(SPRINKLER.map((n) => n.id)).reduce(
      (s, v) => s + jointProbability(SPRINKLER, v),
      0,
    );
    expect(total).toBeCloseTo(1, 12);
  });
  it('wet grass raises the probability of rain and explaining away lowers it again', () => {
    expect(posteriorMarginals(SPRINKLER, { pasto: 1 }).marginals.lluvia).toBeCloseTo(0.7079, 4);
    expect(posteriorMarginals(SPRINKLER, { pasto: 1, aspersor: 1 }).marginals.lluvia).toBeCloseTo(
      0.3204,
      4,
    );
  });
  it('variable elimination agrees with enumeration for any order', () => {
    const exact = posteriorMarginals(SPRINKLER, { pasto: 1 }).marginals.nublado ?? NaN;
    for (const order of [
      ['lluvia', 'aspersor'],
      ['aspersor', 'lluvia'],
    ]) {
      expect(
        variableElimination(SPRINKLER, 'nublado', { pasto: 1 }, order).probability,
      ).toBeCloseTo(exact, 10);
    }
  });
});

describe('d-separation', () => {
  const dag = {
    nodes: ['nublado', 'aspersor', 'lluvia', 'pasto'],
    edges: [
      ['nublado', 'aspersor'],
      ['nublado', 'lluvia'],
      ['aspersor', 'pasto'],
      ['lluvia', 'pasto'],
    ] as const,
  };
  it('a fork is blocked by observing its middle and a collider is opened by observing it', () => {
    expect(dSeparation(dag, 'aspersor', 'lluvia', []).separated).toBe(false);
    expect(dSeparation(dag, 'aspersor', 'lluvia', ['nublado']).separated).toBe(true);
    expect(dSeparation(dag, 'aspersor', 'lluvia', ['nublado', 'pasto']).separated).toBe(false);
  });
});

describe('Markov random fields and belief propagation', () => {
  const chain: PairwiseMrf = {
    nodes: ['a', 'b', 'c', 'd'],
    edges: [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'd'],
    ],
    unary: { a: [1, 3], b: [1, 1], c: [1, 1], d: [2, 1] },
    coupling: 0.8,
  };
  it('belief propagation is exact on a chain after as many rounds as its diameter', () => {
    const exact = mrfExact(chain).marginals;
    const beliefs = beliefPropagation(chain, 3).at(-1)?.beliefs ?? {};
    for (const n of chain.nodes) expect(beliefs[n]).toBeCloseTo(exact[n] ?? NaN, 10);
  });
  it('on a cycle the beliefs are only an approximation', () => {
    const loop = { ...chain, edges: [...chain.edges, ['d', 'a'] as const] };
    const exact = mrfExact(loop).marginals.a ?? NaN;
    const approx = beliefPropagation(loop, 30).at(-1)?.beliefs.a ?? NaN;
    expect(Math.abs(approx - exact)).toBeGreaterThan(0.01);
  });
});

describe('linear-chain CRF', () => {
  const crf = {
    unary: [
      [2, 0],
      [0.5, 0.3],
      [0, 1.5],
      [0.2, 0.4],
    ],
    transition: [
      [0.5, -0.5],
      [-0.5, 0.5],
    ],
  };
  it('marginals sum to 1 at each position', () => {
    crfMarginals(crf).marginals.forEach((row) =>
      expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12),
    );
  });
  it('Viterbi finds the best sequence by brute force', () => {
    let best = -Infinity;
    let arg: number[] = [];
    for (let m = 0; m < 16; m += 1) {
      const y = [3, 2, 1, 0].map((s) => (m >> s) & 1);
      const score =
        y.reduce((s, label, t) => s + (crf.unary[t]?.[label] ?? 0), 0) +
        y.slice(1).reduce((s, label, t) => s + (crf.transition[y[t] ?? 0]?.[label] ?? 0), 0);
      if (score > best) {
        best = score;
        arg = y;
      }
    }
    const out = crfViterbi(crf);
    expect(out.labels).toEqual(arg);
    expect(out.score).toBeCloseTo(best, 12);
  });
});
