import { describe, expect, it } from 'vitest';
import { covarianceMatrix } from '../../../src/lib/multivariate/descriptive.ts';
import {
  kernelPca,
  probabilisticPca,
  rbfKernel,
} from '../../../src/lib/multivariate/pcaVariants.ts';
import { eigenSymmetric } from '../../../src/lib/linalg/index.ts';
import { Random } from '../../../src/lib/random/index.ts';

describe('probabilistic PCA', () => {
  it('noise variance is the mean of the discarded eigenvalues and the model keeps the total variance', () => {
    const random = new Random(3);
    const data = Array.from({ length: 400 }, () => {
      const z = random.normal(0, 2);
      return [
        z + random.normal(0, 0.3),
        -z + random.normal(0, 0.3),
        0.5 * z + random.normal(0, 0.3),
      ];
    });
    const model = probabilisticPca(data, 1);
    const { values } = eigenSymmetric(covarianceMatrix(data, false));
    expect(model.noiseVariance).toBeCloseTo(((values[1] ?? 0) + (values[2] ?? 0)) / 2, 10);
    const traceModel = model.covariance.reduce((s, row, j) => s + (row[j] ?? 0), 0);
    const traceData = values.reduce((a, b) => a + b, 0);
    expect(traceModel).toBeCloseTo(traceData, 9);
    expect(model.noiseVariance).toBeGreaterThan(0.05);
    expect(model.noiseVariance).toBeLessThan(0.15);
  });
});

describe('kernel PCA', () => {
  it('the kernel is 1 at zero distance and the first component separates concentric rings', () => {
    expect(rbfKernel([1, 2], [1, 2], 3)).toBe(1);
    const random = new Random(6);
    const ring = (r: number) =>
      Array.from({ length: 60 }, () => {
        const a = random.uniform(0, 2 * Math.PI);
        return [r * Math.cos(a), r * Math.sin(a)];
      });
    const inner = ring(0.5);
    const outer = ring(2);
    const result = kernelPca([...inner, ...outer], 0.5, 2);
    const first = result.scores.map((row) => row[0] ?? 0);
    const innerScores = first.slice(0, 60);
    const outerScores = first.slice(60);
    const separated =
      Math.max(...innerScores) < Math.min(...outerScores) ||
      Math.min(...innerScores) > Math.max(...outerScores);
    expect(separated).toBe(true);
    expect(result.values[0]).toBeGreaterThan(result.values[1] ?? 0);
  });
});
