import { describe, expect, it } from 'vitest';
import {
  classify,
  discriminantPosterior,
  fisherDirection,
  fitDiscriminant,
} from '../../../src/lib/multivariate/discriminant.ts';
import { covarianceMatrix } from '../../../src/lib/multivariate/descriptive.ts';
import {
  excessKurtosis,
  fastIca,
  frobeniusError,
  nmf,
  whiten,
} from '../../../src/lib/multivariate/sources.ts';
import { multiply } from '../../../src/lib/linalg/index.ts';
import { Random } from '../../../src/lib/random/index.ts';

function cloud(
  random: Random,
  n: number,
  mx: number,
  my: number,
  sx: number,
  sy: number,
): number[][] {
  return Array.from({ length: n }, () => [random.normal(mx, sx), random.normal(my, sy)]);
}

describe('discriminant analysis', () => {
  const random = new Random(11);
  const a = cloud(random, 300, -1.5, 0, 1, 1);
  const b = cloud(random, 300, 1.5, 0, 1, 1);
  it('LDA puts the boundary midway for equal priors and covariances', () => {
    const model = fitDiscriminant([a, b], 'lineal');
    expect(classify(model, [-0.6, 0])).toBe(0);
    expect(classify(model, [0.6, 0])).toBe(1);
    const post = discriminantPosterior(model, [0, 0]);
    expect(post[0]).toBeGreaterThan(0.35);
    expect(post[0]).toBeLessThan(0.65);
    expect((post[0] ?? 0) + (post[1] ?? 0)).toBeCloseTo(1, 12);
    const w = fisherDirection(a, b);
    expect(Math.abs(w[0] ?? 0)).toBeGreaterThan(5 * Math.abs(w[1] ?? 0));
  });
  it('QDA separates classes that differ only in spread', () => {
    const inner = cloud(random, 400, 0, 0, 0.5, 0.5);
    const outer = cloud(random, 400, 0, 0, 2.5, 2.5);
    const qda = fitDiscriminant([inner, outer], 'cuadratico');
    expect(classify(qda, [0, 0])).toBe(0);
    expect(classify(qda, [3, 3])).toBe(1);
    expect(classify(qda, [-3, -3])).toBe(1);
  });
});

describe('independent components', () => {
  it('whitening gives identity covariance', () => {
    const random = new Random(2);
    const x = Array.from({ length: 500 }, () => {
      const u = random.normal();
      return [u, 0.8 * u + 0.3 * random.normal()];
    });
    const s = covarianceMatrix(whiten(x).data);
    expect(s[0]?.[0]).toBeCloseTo(1, 8);
    expect(s[0]?.[1]).toBeCloseTo(0, 8);
  });
  it('FastICA recovers two mixed non-Gaussian sources', () => {
    const random = new Random(4);
    const n = 2000;
    const s1 = Array.from({ length: n }, () => random.uniform(-Math.sqrt(3), Math.sqrt(3)));
    const s2 = Array.from({ length: n }, (_, i) => Math.sign(Math.sin(i / 7)));
    const mixed = s1.map((v, i) => [v + 0.6 * (s2[i] ?? 0), 0.4 * v + (s2[i] ?? 0)]);
    const result = fastIca(mixed, 2, random);
    const corr = (a: number[], b: number[]) => {
      const ma = a.reduce((x, y) => x + y, 0) / a.length;
      const mb = b.reduce((x, y) => x + y, 0) / b.length;
      let num = 0;
      let da = 0;
      let db = 0;
      a.forEach((v, i) => {
        num += (v - ma) * ((b[i] ?? 0) - mb);
        da += (v - ma) ** 2;
        db += ((b[i] ?? 0) - mb) ** 2;
      });
      return num / Math.sqrt(da * db);
    };
    const c1 = result.sources.map((r) => r[0] ?? 0);
    const c2 = result.sources.map((r) => r[1] ?? 0);
    const best1 = Math.max(Math.abs(corr(c1, s1)), Math.abs(corr(c2, s1)));
    const best2 = Math.max(Math.abs(corr(c1, s2)), Math.abs(corr(c2, s2)));
    expect(best1).toBeGreaterThan(0.98);
    expect(best2).toBeGreaterThan(0.98);
    expect(excessKurtosis(s1)).toBeLessThan(-1);
  });
});

describe('non-negative matrix factorization', () => {
  it('error never increases and an exact rank-2 matrix is recovered', () => {
    const w0 = [
      [1, 0],
      [0, 2],
      [1, 1],
    ];
    const h0 = [
      [1, 2, 0, 1],
      [0, 1, 3, 1],
    ];
    const v = multiply(w0, h0);
    const r = nmf(v, 2, 3000, new Random(3));
    for (let i = 1; i < r.errors.length; i += 1)
      expect(r.errors[i]).toBeLessThanOrEqual((r.errors[i - 1] ?? 0) + 1e-9);
    expect(frobeniusError(v, multiply(r.w, r.h))).toBeLessThan(1e-4);
    r.w
      .flat()
      .concat(r.h.flat())
      .forEach((value) => expect(value).toBeGreaterThanOrEqual(0));
  });
});
