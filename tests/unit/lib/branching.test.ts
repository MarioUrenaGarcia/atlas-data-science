import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  extinctionIterates,
  extinctionProbability,
  galtonWatsonSizes,
  galtonWatsonTree,
  generationMoments,
  OFFSPRING_IDS,
  offspringLaw,
} from '../../../src/lib/stochastic/branching.ts';

describe('offspring laws', () => {
  it('have pmfs that sum to one and the declared mean', () => {
    for (const id of OFFSPRING_IDS) {
      const law = offspringLaw(id, 1.4);
      let total = 0;
      let mean = 0;
      for (let k = 0; k < 200; k += 1) {
        total += law.pmf(k);
        mean += k * law.pmf(k);
      }
      expect(total).toBeCloseTo(1, 9);
      expect(mean).toBeCloseTo(law.mean, 9);
      expect(law.pgf(1)).toBeCloseTo(1, 12);
      expect(law.pgf(0)).toBeCloseTo(law.pmf(0), 12);
    }
  });

  it('samples with the right mean', () => {
    const random = new Random(1);
    for (const id of OFFSPRING_IDS) {
      const law = offspringLaw(id, 1.2);
      const draws = Array.from({ length: 20000 }, () => law.sample(random));
      const mean = draws.reduce((t, v) => t + v, 0) / draws.length;
      expect(Math.abs(mean - law.mean)).toBeLessThan(0.05);
    }
  });
});

describe('extinction', () => {
  it('is certain when m <= 1', () => {
    expect(extinctionProbability(offspringLaw('poisson', 0.8).pgf)).toBeCloseTo(1, 6);
    // The critical case converges slowly (1 - s_n ~ 2 / (sigma^2 n)).
    expect(extinctionProbability(offspringLaw('poisson', 1).pgf, 1e-14)).toBeGreaterThan(0.999);
  });

  it('solves q = exp(2 (q - 1)) for Poisson(2) offspring', () => {
    const q = extinctionProbability(offspringLaw('poisson', 2).pgf);
    expect(q).toBeCloseTo(0.2031878699, 8);
    expect(Math.exp(2 * (q - 1))).toBeCloseTo(q, 10);
  });

  it('matches the closed forms of the geometric and binary laws', () => {
    // Geometric: q = (1 - p) / p = 1 / m. Binary fission: q = (1 - p) / p with p = m / 2.
    expect(extinctionProbability(offspringLaw('geometrica', 2).pgf)).toBeCloseTo(0.5, 9);
    expect(extinctionProbability(offspringLaw('cero-o-dos', 1.5).pgf)).toBeCloseTo(1 / 3, 9);
  });

  it('iterates P(Z_n = 0) increasingly towards q', () => {
    const law = offspringLaw('poisson', 1.5);
    const values = extinctionIterates(law.pgf, 30);
    expect(values[0]).toBe(0);
    expect(values[1]).toBeCloseTo(Math.exp(-1.5), 12);
    expect(values.every((v, i) => i === 0 || v >= (values[i - 1] ?? 0))).toBe(true);
    expect(values[30]).toBeCloseTo(extinctionProbability(law.pgf), 4);
  });

  it('agrees with the simulated share of extinct lines', () => {
    const law = offspringLaw('poisson', 1.5);
    const random = new Random(31);
    let extinct = 0;
    const runs = 4000;
    for (let i = 0; i < runs; i += 1) {
      const sizes = galtonWatsonSizes(law, 40, random, 2000);
      if (sizes.at(-1) === 0) extinct += 1;
    }
    expect(Math.abs(extinct / runs - extinctionProbability(law.pgf))).toBeLessThan(0.025);
  });
});

describe('generation sizes', () => {
  it('have mean m^n and the known variance', () => {
    const law = offspringLaw('poisson', 1.3);
    const random = new Random(77);
    const z3 = Array.from({ length: 20000 }, () => galtonWatsonSizes(law, 3, random)[3] ?? 0);
    const mean = z3.reduce((t, v) => t + v, 0) / z3.length;
    const variance = z3.reduce((t, v) => t + (v - mean) ** 2, 0) / (z3.length - 1);
    const exact = generationMoments(1.3, 1.3, 3);
    expect(exact.mean).toBeCloseTo(1.3 ** 3, 12);
    expect(Math.abs(mean - exact.mean)).toBeLessThan(0.06);
    expect(Math.abs(variance - exact.variance) / exact.variance).toBeLessThan(0.08);
    expect(generationMoments(1, 2, 5).variance).toBe(10);
  });

  it('stores trees whose generations have consistent parents', () => {
    const tree = galtonWatsonTree(offspringLaw('binomial', 1.5), 6, new Random(5));
    tree.parents.forEach((parents, n) => {
      if (n === 0 || parents.length === 0) return;
      expect(parents.length).toBe(tree.sizes[n]);
      expect(Math.max(...parents)).toBeLessThan(tree.sizes[n - 1] ?? 0);
    });
  });
});
