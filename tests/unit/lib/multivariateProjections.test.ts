import { describe, expect, it } from 'vitest';
import {
  bartlettStatistic,
  canonicalCorrelation,
} from '../../../src/lib/multivariate/canonical.ts';
import {
  correspondenceAnalysis,
  indicatorMatrix,
  multipleCorrespondence,
} from '../../../src/lib/multivariate/correspondence.ts';
import {
  classicalScaling,
  distanceMatrix,
  isotonicRegression,
  kruskalStress,
  nonMetricStep,
} from '../../../src/lib/multivariate/scaling.ts';
import { Random } from '../../../src/lib/random/index.ts';

describe('correspondence analysis', () => {
  const table = [
    [20, 10, 5],
    [10, 20, 10],
    [5, 10, 30],
  ];
  it('total inertia equals chi-square over n and the inertias add up to it', () => {
    const n = 120;
    const rows = table.map((r) => r.reduce((a, b) => a + b, 0));
    const cols = [35, 40, 45];
    let chi = 0;
    table.forEach((r, i) =>
      r.forEach((o, j) => {
        const e = ((rows[i] ?? 0) * (cols[j] ?? 0)) / n;
        chi += (o - e) ** 2 / e;
      }),
    );
    const ca = correspondenceAnalysis(table);
    expect(ca.chiSquare).toBeCloseTo(chi, 9);
    expect(ca.inertias.reduce((a, b) => a + b, 0)).toBeCloseTo(ca.totalInertia, 9);
    expect(ca.inertias).toHaveLength(2);
    // Mass-weighted coordinates are centered at the origin.
    const center = ca.rowCoordinates.reduce(
      (s, r, i) => s + (r[0] ?? 0) * (ca.rowMasses[i] ?? 0),
      0,
    );
    expect(center).toBeCloseTo(0, 10);
  });
  it('an independent table has zero inertia', () => {
    const ca = correspondenceAnalysis([
      [10, 20],
      [20, 40],
    ]);
    expect(ca.totalInertia).toBeCloseTo(0, 12);
  });
  it('builds the indicator matrix and corrects MCA inertias', () => {
    expect(
      indicatorMatrix(
        [
          [0, 2],
          [1, 0],
        ],
        [2, 3],
      ),
    ).toEqual([
      [1, 0, 0, 0, 1],
      [0, 1, 1, 0, 0],
    ]);
    const answers = [
      [0, 0],
      [0, 0],
      [1, 1],
      [1, 1],
      [0, 1],
      [1, 0],
      [0, 0],
      [1, 1],
    ];
    const mca = multipleCorrespondence(answers, [2, 2]);
    expect(mca.adjustedInertias[0]).toBeGreaterThan(0);
    mca.inertias.forEach((l, k) => {
      if (l <= 0.5) expect(mca.adjustedInertias[k]).toBe(0);
    });
  });
});

describe('canonical correlation', () => {
  it('finds the shared signal between two sets', () => {
    const random = new Random(5);
    const x: number[][] = [];
    const y: number[][] = [];
    for (let i = 0; i < 400; i += 1) {
      const z = random.normal();
      x.push([z + random.normal(0, 0.5), random.normal()]);
      y.push([random.normal(), z + random.normal(0, 0.5)]);
    }
    const r = canonicalCorrelation(x, y);
    // Shared factor with noise variance 0.25 in each view: correlation 1 / 1.25 = 0.8.
    expect(r.correlations[0]).toBeGreaterThan(0.75);
    expect(r.correlations[0]).toBeLessThan(0.85);
    expect(r.correlations[1]).toBeLessThan(0.15);
    const { df } = bartlettStatistic(r.correlations, 400, 2, 2, 1);
    expect(df).toBe(1);
  });
});

describe('multidimensional scaling', () => {
  const points = [
    [0, 0],
    [3, 0],
    [0, 4],
    [3, 4],
  ];
  it('classical scaling reproduces Euclidean distances', () => {
    const d = distanceMatrix(points);
    const { coordinates, eigenvalues } = classicalScaling(d, 2);
    const back = distanceMatrix(coordinates);
    back.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(d[i]?.[j] ?? 0, 8)));
    expect(eigenvalues[0]).toBeCloseTo(16, 8);
    expect(eigenvalues[1]).toBeCloseTo(9, 8);
  });
  it('isotonic regression pools violators', () => {
    expect(isotonicRegression([1, 3, 2, 4])).toEqual([1, 2.5, 2.5, 4]);
    expect(isotonicRegression([3, 2, 1])).toEqual([2, 2, 2]);
  });
  it('non-metric iterations reduce the stress', () => {
    const d = distanceMatrix(points);
    const monotone = d.map((row) => row.map((v) => v * v));
    let configuration = [
      [0.2, 0.1],
      [1, -0.3],
      [-0.4, 1.1],
      [0.9, 0.8],
    ];
    let first = Number.NaN;
    let stress = Number.NaN;
    for (let it = 0; it < 60; it += 1) {
      const step = nonMetricStep(configuration, monotone);
      if (it === 0) first = step.stress;
      configuration = step.configuration;
      stress = step.stress;
    }
    expect(stress).toBeLessThanOrEqual(first + 1e-12);
    expect(stress).toBeLessThan(0.05);
    expect(kruskalStress(configuration, distanceMatrix(configuration))).toBe(0);
  });
});
