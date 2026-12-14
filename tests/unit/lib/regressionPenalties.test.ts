import { describe, expect, it } from 'vitest';
import { designMatrix, ols } from '../../../src/lib/regression/linear.ts';
import { Random } from '../../../src/lib/random/index.ts';
import {
  elasticNet,
  elasticPenalty,
  lambdaForBudget,
  overfitExpectations,
  penalizedQuadratic,
  standardize,
} from '../../../src/lib/regression/regularization.ts';

describe('penalized quadratic', () => {
  const gram = [
    [1, 0.5],
    [0.5, 1],
  ];
  const target = [2, 0.4];

  it('gives the ridge closed form (C + lambda I)^-1 C t', () => {
    const lambda = 0.7;
    const b = penalizedQuadratic(gram, target, lambda, 0);
    // C t = (2.2, 1.4); C + 0.7 I = [[1.7, .5], [.5, 1.7]], determinant 2.64.
    expect(b[0]).toBeCloseTo((1.7 * 2.2 - 0.5 * 1.4) / 2.64, 10);
    expect(b[1]).toBeCloseTo((1.7 * 1.4 - 0.5 * 2.2) / 2.64, 10);
  });

  it('sets the smaller coefficient exactly to zero with the lasso', () => {
    const b = penalizedQuadratic(gram, target, 0.6, 1);
    expect(b[1]).toBe(0);
    // With b2 = 0 the first coordinate solves 2.2 - b1 = 0.6.
    expect(b[0]).toBeCloseTo(1.6, 10);
  });

  it('matches coordinate descent on standardized data', () => {
    const random = new Random(5);
    const n = 120;
    const columns = Array.from({ length: 3 }, () => Array.from({ length: n }, () => random.normal(0, 1)));
    const y = columns[0]!.map((v, i) => 2 * v - columns[1]![i]! + random.normal(0, 1));
    const s = standardize(columns, y);
    const c = s.x[0]!.map((_, j) => s.x[0]!.map((__, k) => s.x.reduce((t, row) => t + row[j]! * row[k]!, 0) / n));
    const fit = ols(s.x, s.y);
    expect(fit).not.toBeNull();
    const direct = elasticNet(s.x, s.y, 0.3, { alpha: 0.6, tolerance: 1e-13, maxIterations: 5000 });
    const viaGram = penalizedQuadratic(c, fit!.coefficients, 0.3, 0.6);
    direct.forEach((b, j) => expect(viaGram[j]).toBeCloseTo(b, 7));
  });

  it('finds the lambda that spends a given budget', () => {
    const lambda = lambdaForBudget(gram, target, 1.2, 1);
    expect(elasticPenalty(penalizedQuadratic(gram, target, lambda, 1), 1)).toBeCloseTo(1.2, 6);
    expect(lambdaForBudget(gram, target, 5, 1)).toBe(0);
  });
});

describe('overfit expectations', () => {
  it('agree with a simulation of training and test errors', () => {
    const random = new Random(11);
    const n = 30;
    const p = 12;
    let train = 0;
    let test = 0;
    const reps = 400;
    for (let r = 0; r < reps; r += 1) {
      const draw = (m: number) => {
        const columns = Array.from({ length: p }, () => Array.from({ length: m }, () => random.normal(0, 1)));
        const y = columns[0]!.map((v) => 1 + 1.5 * v + random.normal(0, 1));
        return { columns, y };
      };
      const fitData = draw(n);
      const fit = ols(designMatrix(fitData.columns), fitData.y)!;
      const predict = (columns: number[][], i: number) => fit.coefficients.reduce((s, b, j) => s + b * (j === 0 ? 1 : columns[j - 1]![i]!), 0);
      train += fitData.y.reduce((s, v, i) => s + (v - predict(fitData.columns, i)) ** 2, 0) / n / reps;
      const fresh = draw(200);
      test += fresh.y.reduce((s, v, i) => s + (v - predict(fresh.columns, i)) ** 2, 0) / 200 / reps;
    }
    const expected = overfitExpectations(n, p, 1);
    expect(train).toBeCloseTo(expected.train, 1);
    expect(Math.abs(test - expected.test) / expected.test).toBeLessThan(0.05);
  });
});

describe('corner zones of the lasso diamond', () => {
  it('contain exactly the least squares points whose constrained lasso estimate has a zero', async () => {
    const { cornerZones, gram2 } = await import('../../../src/visualizations/archetypes/RegularizationGeometry/geometry.ts');
    const random = new Random(3);
    const s = 1;
    const inside = (point: [number, number], zone: [number, number][]) => {
      // The zones are convex quadrilaterals listed counterclockwise or clockwise; test the sign of every edge.
      const signs = zone.map((a, k) => {
        const b = zone[(k + 1) % zone.length]!;
        return Math.sign((b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]));
      });
      return signs.every((v) => v >= 0) || signs.every((v) => v <= 0);
    };
    for (let k = 0; k < 200; k += 1) {
      const rho = random.uniform(-0.8, 0.8);
      const t: [number, number] = [random.uniform(-3, 3), random.uniform(-3, 3)];
      if (Math.abs(t[0]) + Math.abs(t[1]) <= s) continue;
      const gram = gram2(rho);
      const b = penalizedQuadratic(gram, t, lambdaForBudget(gram, t, s, 1), 1);
      const hasZero = b.some((value) => Math.abs(value) < 1e-7);
      const inZone = cornerZones(s, 20).some((zone) => inside(t, zone));
      expect(inZone).toBe(hasZero);
    }
  });
});
