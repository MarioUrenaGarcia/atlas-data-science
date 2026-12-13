import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  ancova,
  greenhouseGeisser,
  manova,
  mauchly,
  oneWayAnova,
  plannedContrast,
  repeatedMeasuresAnova,
  twoWayAnova,
} from '../../../src/lib/regression/anova.ts';
import { designMatrix, ols } from '../../../src/lib/regression/linear.ts';

const groups = [
  [4, 5, 6, 5],
  [6, 7, 8, 7],
  [9, 8, 10, 9],
];

describe('one way ANOVA', () => {
  const result = oneWayAnova(groups);

  it('splits the total sum of squares into between and within', () => {
    expect(result.groupMeans).toEqual([5, 7, 9]);
    expect(result.between).toBeCloseTo(32, 12);
    expect(result.within).toBeCloseTo(6, 12);
    expect(result.total).toBeCloseTo(38, 12);
    expect(result.f).toBeCloseTo(16 / (6 / 9), 12);
    expect(result.etaSquared).toBeCloseTo(32 / 38, 12);
    expect(result.omegaSquared).toBeCloseTo((32 - 2 * (6 / 9)) / (38 + 6 / 9), 12);
  });

  it('agrees with the F test of a regression on group indicators', () => {
    const y = groups.flat();
    const labels = groups.flatMap((g, i) => g.map(() => i));
    const fit = ols(
      designMatrix([labels.map((l) => (l === 1 ? 1 : 0)), labels.map((l) => (l === 2 ? 1 : 0))]),
      y,
    );
    expect(fit?.fStatistic).toBeCloseTo(result.f, 10);
    expect(fit?.fPValue).toBeCloseTo(result.pValue, 10);
  });

  it('tests a planned contrast with the pooled variance', () => {
    const contrast = plannedContrast(groups, [-1, 0, 1]);
    expect(contrast.estimate).toBeCloseTo(4, 12);
    expect(contrast.standardError).toBeCloseTo(Math.sqrt((6 / 9) * 0.5), 12);
    expect(contrast.df).toBe(9);
  });
});

describe('two way ANOVA', () => {
  it('has additive sums of squares in a balanced design and detects an interaction', () => {
    const cells = [
      [
        [10, 11],
        [12, 13],
      ],
      [
        [14, 15],
        [24, 25],
      ],
    ];
    const result = twoWayAnova(cells);
    const total = cells.flat(2).reduce((s, v) => s + (v - 15.5) ** 2, 0);
    expect(result.table[4]?.sumOfSquares).toBeCloseTo(total, 10);
    expect(result.table[2]?.sumOfSquares).toBeCloseTo(32, 10);
    expect(result.table[2]?.pValue).toBeLessThan(0.01);
    expect(result.cellMeans).toEqual([
      [10.5, 12.5],
      [14.5, 24.5],
    ]);
  });
});

describe('ANCOVA', () => {
  it('adjusts group means for the covariate', () => {
    const a = { x: [1, 2, 3, 4], y: [3, 5, 7, 9] };
    const b = { x: [5, 6, 7, 8], y: [11.5, 13.5, 15.5, 17.5] };
    const result = ancova([a, b]);
    expect(result.slope).toBeCloseTo(2, 10);
    expect(result.rawMeans[1]! - result.rawMeans[0]!).toBeCloseTo(8.5, 10);
    expect(result.adjustedMeans[1]! - result.adjustedMeans[0]!).toBeCloseTo(0.5, 10);
  });
});

describe('MANOVA and repeated measures', () => {
  it('gives Wilks near 1 for identical groups and small for separated ones', () => {
    const random = new Random(2);
    const make = (shift: number) =>
      Array.from({ length: 30 }, () => [random.normal(shift, 1), random.normal(0, 1)]);
    const separated = manova([make(0), make(3)]);
    expect(separated.wilks).toBeLessThan(0.3);
    expect(separated.pValue).toBeLessThan(0.001);
    const same = manova([make(0), make(0)]);
    expect(same.wilks).toBeGreaterThan(0.85);
    expect(separated.pillai).toBeCloseTo(1 - separated.wilks, 10);
  });

  it('removes the subject variation and reports sphericity diagnostics', () => {
    const data = [
      [10, 12, 15],
      [20, 23, 25],
      [30, 31, 36],
      [15, 18, 20],
      [25, 26, 31],
    ];
    const result = repeatedMeasuresAnova(data);
    const total = data
      .flat()
      .reduce((s, v, _, all) => s + (v - all.reduce((t, u) => t + u, 0) / all.length) ** 2, 0);
    expect(result.table.reduce((s, r) => s + r.sumOfSquares, 0)).toBeCloseTo(total, 10);
    expect(result.table[0]?.pValue).toBeLessThan(0.001);
    expect(result.epsilon).toBeGreaterThanOrEqual(0.5);
    expect(result.epsilon).toBeLessThanOrEqual(1);
    const test = mauchly(data);
    expect(test.w).toBeGreaterThan(0);
    expect(test.w).toBeLessThanOrEqual(1);
  });

  it('gives epsilon 1 when the covariance is compound symmetric', () => {
    const random = new Random(4);
    const data = Array.from({ length: 500 }, () => {
      const subject = random.normal(0, 2);
      return [0, 1, 2, 3].map((c) => c + subject + random.normal(0, 1));
    });
    expect(greenhouseGeisser(data)).toBeGreaterThan(0.95);
    expect(mauchly(data).pValue).toBeGreaterThan(0.001);
  });
});
