import { describe, expect, it } from 'vitest';
import {
  aitchisonDistance,
  alr,
  closure,
  clr,
  clrInverse,
  compositionalCenter,
  ilr,
  perturb,
  power,
} from '../../../src/lib/multivariate/compositional.ts';
import {
  evaluateCurve,
  fourierBasis,
  functionalPca,
  smoothCurve,
} from '../../../src/lib/multivariate/functional.ts';
import {
  chiSquareQuantiles,
  mahalanobisDistances,
  mardiaTest,
} from '../../../src/lib/multivariate/normality.ts';
import { Random } from '../../../src/lib/random/index.ts';

describe('compositional data', () => {
  const x = [0.2, 0.3, 0.5];
  const y = [0.1, 0.6, 0.3];
  it('clr sums to zero and inverts', () => {
    const z = clr(x);
    expect(z.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 12);
    clrInverse(z).forEach((v, j) => expect(v).toBeCloseTo(x[j] ?? 0, 12));
    expect(alr(x)[0]).toBeCloseTo(Math.log(0.2 / 0.5), 12);
  });
  it('ilr is an isometry for the Aitchison distance and the distance is scale invariant', () => {
    const a = ilr(x);
    const b = ilr(y);
    const euclid = Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0));
    expect(euclid).toBeCloseTo(aitchisonDistance(x, y), 12);
    expect(aitchisonDistance([2, 3, 5], [1, 6, 3])).toBeCloseTo(aitchisonDistance(x, y), 12);
  });
  it('perturbation and powering behave like vector operations', () => {
    expect(perturb(x, [1, 1, 1])).toEqual(closure(x));
    const doubled = clr(power(2, x));
    clr(x).forEach((v, j) => expect(doubled[j]).toBeCloseTo(2 * v, 12));
    compositionalCenter([x, x]).forEach((v, j) => expect(v).toBeCloseTo(x[j] ?? 0, 12));
  });
});

describe('functional data', () => {
  it('the Fourier basis is orthonormal on a fine grid', () => {
    const m = 2000;
    let cross = 0;
    let square = 0;
    for (let i = 0; i < m; i += 1) {
      const phi = fourierBasis((i + 0.5) / m, 4);
      cross += ((phi[1] ?? 0) * (phi[2] ?? 0)) / m;
      square += (phi[3] ?? 0) ** 2 / m;
    }
    expect(cross).toBeCloseTo(0, 6);
    expect(square).toBeCloseTo(1, 6);
  });
  it('smoothing recovers a smooth curve from noisy points', () => {
    const random = new Random(1);
    const times = Array.from({ length: 60 }, (_, i) => i / 59);
    const truth = (t: number) => Math.sin(2 * Math.PI * t);
    const values = times.map((t) => truth(t) + random.normal(0, 0.2));
    const c = smoothCurve(times, values, 9, 1e-6);
    expect(Math.abs(evaluateCurve(c, 0.25) - 1)).toBeLessThan(0.15);
  });
  it('functional PCA finds the single mode of variation', () => {
    const random = new Random(2);
    const grid = Array.from({ length: 41 }, (_, j) => j / 40);
    const curves = Array.from({ length: 200 }, () => {
      const score = random.normal(0, 2);
      return grid.map((t) => score * Math.SQRT2 * Math.sin(Math.PI * t));
    });
    const f = functionalPca(curves);
    expect(f.explained[0]).toBeGreaterThan(0.999);
    expect(f.values[0]).toBeGreaterThan(3);
    expect(f.values[0]).toBeLessThan(5);
  });
});

describe('multivariate normality', () => {
  it('normal data pass Mardia and uniform data fail the kurtosis test', () => {
    const random = new Random(9);
    const normalData = Array.from({ length: 300 }, () => [random.normal(), random.normal()]);
    const ok = mardiaTest(normalData);
    expect(ok.kurtosis).toBeGreaterThan(7);
    expect(ok.kurtosis).toBeLessThan(9);
    expect(ok.skewnessDf).toBe(4);
    const uniform = Array.from({ length: 300 }, () => [
      random.uniform(-1, 1),
      random.uniform(-1, 1),
    ]);
    expect(mardiaTest(uniform).kurtosisPValue).toBeLessThan(0.01);
  });
  it('distances and chi-square quantiles have matching sizes', () => {
    const d = mahalanobisDistances([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ]);
    expect(d).toHaveLength(5);
    // The sum of squared Mahalanobis distances with the n - 1 covariance is (n - 1) p.
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(4 * 2, 9);
    expect(chiSquareQuantiles(4, 2)[0]).toBeCloseTo(-2 * Math.log(1 - 0.125), 6);
  });
});
