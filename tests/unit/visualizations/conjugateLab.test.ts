import { describe, expect, it } from 'vitest';
import { gamma, normal } from '../../../src/lib/distributions/index.ts';
import { parametersSchema } from '../../../src/visualizations/archetypes/ConjugateLab/schema.ts';
import {
  areaPoints,
  centralInterval,
  densityTop,
  f1,
  fHyper,
  sharedRange,
} from '../../../src/visualizations/archetypes/ConjugateLab/shared.ts';

describe('ConjugateLab helpers', () => {
  it('gives the central interval of the gamma posterior used in the examples', () => {
    const [lo, hi] = centralInterval(gamma(38, 10));
    expect(lo).toBeCloseTo(2.689, 3);
    expect(hi).toBeCloseTo(5.1, 3);
  });

  it('builds a range that holds both distributions and respects the bounds', () => {
    const [lo, hi] = sharedRange([gamma(6, 2), gamma(38, 10)], [0, Infinity]);
    expect(lo).toBeGreaterThanOrEqual(0);
    expect(lo).toBeLessThan(gamma(6, 2).quantile(0.01));
    expect(hi).toBeGreaterThan(gamma(6, 2).quantile(0.99));
  });

  it('fits the tallest density with some headroom', () => {
    const d = normal(0, 1);
    const top = densityTop([(x) => d.pdf(x)], [-3, 3]);
    expect(top).toBeGreaterThan(d.pdf(0));
    expect(top).toBeLessThan(d.pdf(0) * 1.2);
  });

  it('closes the shaded area on the axis', () => {
    const points = areaPoints(() => 1, 0, 2, 4);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points.at(-1)).toEqual({ x: 2, y: 0 });
    expect(points).toHaveLength(7);
  });

  it('formats measurements and hyperparameters', () => {
    expect(f1(504)).toBe('504.0');
    expect(fHyper(38)).toBe('38');
    expect(fHyper(31.6178)).toBe('31.62');
  });
});

describe('ConjugateLab schema', () => {
  it('accepts each mode with its own fields', () => {
    expect(
      parametersSchema.safeParse({ modo: 'beta-binomial', a: 2, b: 18, datos: [0, 1] }).success,
    ).toBe(true);
    expect(
      parametersSchema.safeParse({ modo: 'gamma-poisson', alpha: 6, beta: 2, datos: [4, 2] })
        .success,
    ).toBe(true);
    expect(
      parametersSchema.safeParse({
        modo: 'normal-normal',
        mu0: 22,
        tau0: 1.5,
        sigma: 0.8,
        datos: [23.1],
        unidad: '°C',
      }).success,
    ).toBe(true);
  });

  it('rejects categories that do not match the concentrations', () => {
    const base = { modo: 'dirichlet', alphas: [2, 2, 2], categorias: ['CH', 'M', 'G'] };
    expect(parametersSchema.safeParse({ ...base, datos: [0, 1, 2] }).success).toBe(true);
    expect(parametersSchema.safeParse({ ...base, datos: [0, 3] }).success).toBe(false);
    expect(
      parametersSchema.safeParse({ ...base, categorias: ['CH', 'M'], datos: [0] }).success,
    ).toBe(false);
  });

  it('rejects more successes than trials in the conjugacy mode', () => {
    expect(
      parametersSchema.safeParse({ modo: 'conjugados', a: 1, b: 1, exitos: 6, ensayos: 5 }).success,
    ).toBe(false);
  });
});
