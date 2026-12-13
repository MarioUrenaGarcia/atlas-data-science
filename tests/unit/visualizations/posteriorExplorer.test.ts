import { describe, expect, it } from 'vitest';
import { parametersSchema } from '../../../src/visualizations/archetypes/PosteriorExplorer/schema.ts';
import {
  betaSd,
  binomialLikelihood,
  centralInterval,
  successesAfter,
} from '../../../src/visualizations/archetypes/PosteriorExplorer/shared.ts';

describe('PosteriorExplorer helpers', () => {
  it('spreads the successes so every prefix keeps the final proportion and ends exactly', () => {
    const counts = Array.from({ length: 11 }, (_, k) => successesAfter(k, 10, 7));
    expect(counts.at(-1)).toBe(7);
    counts.slice(1).forEach((count, i) => {
      expect(count - (counts[i] ?? 0)).toBeGreaterThanOrEqual(0);
      expect(count - (counts[i] ?? 0)).toBeLessThanOrEqual(1);
    });
    expect(successesAfter(0, 0, 0)).toBe(0);
  });

  it('matches the beta quantiles and standard deviation used in the examples', () => {
    const [lo, hi] = centralInterval({ a: 8, b: 4 });
    expect(lo).toBeCloseTo(0.3903, 4);
    expect(hi).toBeCloseTo(0.8907, 4);
    expect(betaSd({ a: 21, b: 9 })).toBeCloseTo(0.0823, 4);
  });

  it('evaluates the binomial likelihood, including the end points', () => {
    expect(binomialLikelihood(0.15, 3, 20)).toBeCloseTo(0.2428, 4);
    expect(binomialLikelihood(1, 10, 10)).toBe(1);
    expect(binomialLikelihood(0, 1, 10)).toBe(0);
  });
});

describe('PosteriorExplorer schema', () => {
  it('requires a sequence in the sequential mode and counts elsewhere', () => {
    const base = { modelo: 'beta-binomial', a: 2, b: 2 };
    expect(
      parametersSchema.safeParse({ ...base, modo: 'secuencial', secuencia: [1, 0] }).success,
    ).toBe(true);
    expect(parametersSchema.safeParse({ ...base, modo: 'secuencial' }).success).toBe(false);
    expect(
      parametersSchema.safeParse({ ...base, modo: 'posterior', exitos: 6, ensayos: 10 }).success,
    ).toBe(true);
    expect(
      parametersSchema.safeParse({ ...base, modo: 'posterior', exitos: 11, ensayos: 10 }).success,
    ).toBe(false);
  });
});
