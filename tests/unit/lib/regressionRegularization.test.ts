import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { ols } from '../../../src/lib/regression/linear.ts';
import {
  elasticNet,
  groupLasso,
  lambdaGrid,
  lambdaMax,
  lars,
  lasso,
  regularizationPath,
  ridge,
  ridgeDegreesOfFreedom,
  softThreshold,
  standardize,
  unstandardize,
} from '../../../src/lib/regression/regularization.ts';

function sample(n: number, p: number, seed: number) {
  const random = new Random(seed);
  const columns = Array.from({ length: p }, () =>
    Array.from({ length: n }, () => random.normal(0, 1)),
  );
  const truth = [3, -2, 0, 0, 1.5, 0].slice(0, p);
  const y = Array.from(
    { length: n },
    (_, i) =>
      1 + columns.reduce((s, c, j) => s + (c[i] ?? 0) * (truth[j] ?? 0), 0) + random.normal(0, 0.5),
  );
  return { columns, y, s: standardize(columns, y) };
}

describe('standardization', () => {
  it('centers and scales, and maps coefficients back to the original scale', () => {
    const { columns, y, s } = sample(50, 3, 1);
    const col = s.x.map((row) => row[0] ?? 0);
    expect(col.reduce((a, v) => a + v, 0)).toBeCloseTo(0, 10);
    expect(col.reduce((a, v) => a + v * v, 0) / 50).toBeCloseTo(1, 10);
    const standardOls = ridge(s.x, s.y, 0);
    const original = ols(
      columns[0]!.map((_, i) => [1, ...columns.map((c) => c[i] ?? 0)]),
      y,
    );
    unstandardize(s, standardOls).forEach((b, j) =>
      expect(b).toBeCloseTo(original?.coefficients[j] ?? 0, 8),
    );
  });
});

describe('ridge', () => {
  const { s } = sample(40, 4, 2);

  it('shrinks the norm as lambda grows and has p degrees of freedom at zero', () => {
    const norms = [0, 0.1, 1, 10].map((l) => Math.hypot(...ridge(s.x, s.y, l)));
    for (let k = 1; k < norms.length; k += 1) expect(norms[k]).toBeLessThan(norms[k - 1] ?? 0);
    expect(ridgeDegreesOfFreedom(s.x, 0)).toBeCloseTo(4, 8);
    expect(ridgeDegreesOfFreedom(s.x, 1)).toBeLessThan(4);
  });

  it('equals the elastic net with alpha 0', () => {
    const a = ridge(s.x, s.y, 0.3);
    const b = elasticNet(s.x, s.y, 0.3, { alpha: 0, tolerance: 1e-13, maxIterations: 20000 });
    a.forEach((v, j) => expect(b[j]).toBeCloseTo(v, 7));
  });
});

describe('lasso', () => {
  it('is the soft threshold of OLS for an orthonormal design', () => {
    // Columns with x_j^T x_k = n delta_jk, so the lasso has a closed form.
    const x = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    const y = [3, 1, -1, -2.6];
    const olsBeta = [0, 1].map(
      (j) => x.reduce((s, row, i) => s + (row[j] ?? 0) * (y[i] ?? 0), 0) / 4,
    );
    const beta = lasso(x, y, 0.5);
    beta.forEach((b, j) => expect(b).toBeCloseTo(softThreshold(olsBeta[j] ?? 0, 0.5), 10));
  });

  it('is all zeros at lambda max and starts selecting just below it', () => {
    const { s } = sample(60, 6, 3);
    const top = lambdaMax(s.x, s.y);
    expect(lasso(s.x, s.y, top).every((b) => b === 0)).toBe(true);
    expect(lasso(s.x, s.y, top * 0.95).filter((b) => b !== 0).length).toBe(1);
  });

  it('drops the irrelevant predictors for a moderate lambda', () => {
    const { s } = sample(200, 6, 4);
    const beta = lasso(s.x, s.y, 0.2);
    expect(beta[2]).toBe(0);
    expect(beta[3]).toBe(0);
    expect(beta[0]).not.toBe(0);
  });

  it('follows a path that adds variables as lambda decreases', () => {
    const { s } = sample(80, 6, 5);
    const grid = lambdaGrid(lambdaMax(s.x, s.y), 20, 0.01);
    const path = regularizationPath(s.x, s.y, grid, 'lasso');
    const counts = path.map((b) => b.filter((v) => v !== 0).length);
    expect(counts[0]).toBe(0);
    expect(counts[counts.length - 1]).toBeGreaterThanOrEqual(3);
    expect(grid[0]).toBeGreaterThan(grid[19] ?? 0);
  });
});

describe('LARS and group lasso', () => {
  it('enters the most correlated variable first and ends at least squares', () => {
    const { s } = sample(50, 4, 6);
    const steps = lars(s.x, s.y);
    const correlations = [0, 1, 2, 3].map((j) =>
      Math.abs(s.x.reduce((t, row, i) => t + (row[j] ?? 0) * (s.y[i] ?? 0), 0)),
    );
    expect(steps[0]?.active[0]).toBe(correlations.indexOf(Math.max(...correlations)));
    const last = steps[steps.length - 1]?.beta ?? [];
    ridge(s.x, s.y, 0).forEach((b, j) => expect(last[j]).toBeCloseTo(b, 6));
    for (let k = 1; k < steps.length; k += 1)
      expect(steps[k]?.correlation).toBeLessThan(steps[k - 1]?.correlation ?? 0);
  });

  it('keeps or drops whole groups', () => {
    const { s } = sample(100, 6, 7);
    const groups = [
      [0, 1],
      [2, 3],
      [4, 5],
    ];
    const strong = groupLasso(s.x, s.y, groups, 10);
    expect(strong.every((b) => b === 0)).toBe(true);
    const moderate = groupLasso(s.x, s.y, groups, 0.3);
    groups.forEach((g) => {
      const zeros = g.filter((j) => moderate[j] === 0).length;
      expect(zeros === 0 || zeros === g.length).toBe(true);
    });
    expect(moderate[0]).not.toBe(0);
  });
});
