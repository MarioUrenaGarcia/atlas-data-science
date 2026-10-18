import { describe, expect, it } from 'vitest';
import {
  adjustForLabelShift,
  assignFolds,
  auc,
  binaryMetrics,
  binShares,
  ksTwoSample,
  normalDensityRatio,
  oversample,
  psi,
  randomSplit,
  referenceEdges,
  smote,
  twoClasses,
  undersample,
} from '../../../src/lib/dataprep/shift.ts';
import { Random } from '../../../src/lib/random/index.ts';

describe('binaryMetrics', () => {
  it('reproduces the confusion matrix example of the imbalance card', () => {
    // 20 positives (8 detected) and 980 negatives (5 false alarms).
    const labels = [...Array(20).fill(1), ...Array(980).fill(0)];
    const predictions = [
      ...Array(8).fill(1),
      ...Array(12).fill(0),
      ...Array(5).fill(1),
      ...Array(975).fill(0),
    ];
    const m = binaryMetrics(labels, predictions);
    expect(m.accuracy).toBeCloseTo(0.983, 10);
    expect(m.recall).toBeCloseTo(0.4, 10);
    expect(m.precision).toBeCloseTo(8 / 13, 10);
    expect(m.balancedAccuracy).toBeCloseTo((0.4 + 975 / 980) / 2, 10);
  });

  it('leaves precision undefined when nothing is flagged', () => {
    expect(binaryMetrics([1, 0], [0, 0]).precision).toBeNaN();
  });
});

describe('resampling', () => {
  const points = twoClasses(10, 90, 2, new Random(3));

  it('undersampling keeps every positive and the requested negatives', () => {
    const out = undersample(points, 10, new Random(1));
    expect(out.filter((p) => p.label === 1)).toHaveLength(10);
    expect(out.filter((p) => p.label === 0)).toHaveLength(10);
  });

  it('oversampling duplicates positives until the target', () => {
    const out = oversample(points, 90, new Random(1));
    expect(out.filter((p) => p.label === 1)).toHaveLength(90);
    expect(out.filter((p) => p.label === 0)).toHaveLength(90);
  });

  it('SMOTE places each synthetic point on the segment between two positives', () => {
    const minority = points.filter((p) => p.label === 1);
    const synthetic = smote(points, 40, 3, new Random(2));
    expect(synthetic).toHaveLength(40);
    for (const s of synthetic) {
      const a = minority[s.from];
      const b = minority[s.to];
      expect(a && b).toBeTruthy();
      if (!a || !b) continue;
      expect(s.gap).toBeGreaterThanOrEqual(0);
      expect(s.gap).toBeLessThan(1);
      expect(s.x).toBeCloseTo(a.x + s.gap * (b.x - a.x), 10);
      expect(s.y).toBeCloseTo(a.y + s.gap * (b.y - a.y), 10);
    }
  });
});

describe('auc', () => {
  it('is 1 for a perfect ranking, 0.5 for ties and counts pairs otherwise', () => {
    expect(auc([0.9, 0.8, 0.1, 0.2], [1, 1, 0, 0])).toBe(1);
    expect(auc([0.5, 0.5, 0.5, 0.5], [1, 1, 0, 0])).toBe(0.5);
    // Pairs (positive, negative): (0.9,0.7) yes, (0.9,0.95) no, (0.6,0.7) no, (0.6,0.95) no.
    expect(auc([0.9, 0.6, 0.7, 0.95], [1, 1, 0, 0])).toBeCloseTo(0.25, 10);
  });
});

describe('drift detection', () => {
  it('reproduces the PSI example with four quartile bins', () => {
    const value = psi([0.25, 0.25, 0.25, 0.25], [0.15, 0.2, 0.3, 0.35]).total;
    expect(value).toBeCloseTo(0.105, 3);
  });

  it('gives zero PSI for identical shares', () => {
    expect(psi([0.1, 0.4, 0.5], [0.1, 0.4, 0.5]).total).toBe(0);
  });

  it('builds deciles that split the reference evenly', () => {
    const reference = Array.from({ length: 1000 }, (_, i) => i);
    const edges = referenceEdges(reference, 10);
    expect(edges).toHaveLength(9);
    for (const share of binShares(reference, edges)) expect(share).toBeCloseTo(0.1, 2);
  });

  it('KS distance is the largest gap between empirical distribution functions', () => {
    const r = ksTwoSample([1, 2, 3, 4], [3, 4, 5, 6]);
    expect(r.statistic).toBeCloseTo(0.5, 10);
  });

  it('KS rejects a clear shift and not a sample from the same law', () => {
    const random = new Random(11);
    const a = Array.from({ length: 500 }, () => random.normal());
    const same = Array.from({ length: 500 }, () => random.normal());
    const shifted = Array.from({ length: 500 }, () => random.normal(1, 1));
    expect(ksTwoSample(a, same).pValue).toBeGreaterThan(0.01);
    expect(ksTwoSample(a, shifted).pValue).toBeLessThan(1e-6);
  });
});

describe('shift corrections', () => {
  it('label shift correction matches the worked example', () => {
    expect(adjustForLabelShift(0.7, 0.5, 0.2)).toBeCloseTo(0.28 / 0.76, 10);
    expect(adjustForLabelShift(0.6, 0.5, 0.5)).toBeCloseTo(0.6, 10);
  });

  it('importance weight between N(0, 1) and N(2, 1) is exp(2x - 2)', () => {
    for (const x of [0, 1, 2, 3])
      expect(normalDensityRatio(x, 0, 1, 2, 1)).toBeCloseTo(Math.exp(2 * x - 2), 10);
  });
});

describe('splits', () => {
  it('random split has the requested sizes', () => {
    const parts = randomSplit(100, [0.6, 0.2, 0.2], new Random(4));
    expect(parts.filter((p) => p === 0)).toHaveLength(60);
    expect(parts.filter((p) => p === 1)).toHaveLength(20);
    expect(parts.filter((p) => p === 2)).toHaveLength(20);
  });

  it('stratified folds give every fold one or two of six positives', () => {
    const labels = Array.from({ length: 60 }, (_, i) => (i < 6 ? 1 : 0));
    for (let seed = 1; seed <= 20; seed += 1) {
      const folds = assignFolds(labels, 5, true, new Random(seed));
      const counts = [0, 1, 2, 3, 4].map(
        (f) => labels.filter((l, i) => l === 1 && folds[i] === f).length,
      );
      for (const c of counts) expect(c === 1 || c === 2).toBe(true);
      const sizes = [0, 1, 2, 3, 4].map((f) => folds.filter((v) => v === f).length);
      expect(sizes).toEqual([12, 12, 12, 12, 12]);
    }
  });
});
