import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  averageReplications,
  batchMeans,
  batchMeansInterval,
  coverageExperiment,
  covers,
  lag1Autocorrelation,
  lindleyWaits,
  naiveInterval,
  steadyStateWait,
  tQuantile,
  welchMovingAverage,
} from '../../../src/lib/stochastic/outputAnalysis.ts';

describe('Lindley recursion', () => {
  it('converges to the M/M/1 mean wait', () => {
    const waits = lindleyWaits(0.8, 1, 400000, new Random(1));
    const m = waits.reduce((s, v) => s + v, 0) / waits.length;
    expect(steadyStateWait(0.8, 1)).toBeCloseTo(4, 12);
    expect(m).toBeCloseTo(4, 0);
  });

  it('starts at the given initial wait', () => {
    expect(lindleyWaits(0.5, 1, 3, new Random(1), 7)[0]).toBe(7);
  });
});

describe('Welch procedure', () => {
  it('averages replications pointwise', () => {
    expect(
      averageReplications([
        [1, 2, 3],
        [3, 4, 5, 6],
      ]),
    ).toEqual([2, 3, 4]);
  });

  it('uses centered windows that shrink at the start', () => {
    expect(welchMovingAverage([1, 2, 3, 4, 5, 6], 2)).toEqual([1, 2, 3, 4]);
    expect(welchMovingAverage([0, 6, 0, 6, 0], 1)).toEqual([0, 2, 4, 2]);
  });
});

describe('intervals', () => {
  it('uses Student t quantiles', () => {
    expect(tQuantile(0.95, 9)).toBeCloseTo(2.262, 3);
    const interval = naiveInterval([1, 2, 3, 4, 5], 0.95);
    expect(interval.center).toBe(3);
    expect(interval.halfWidth).toBeCloseTo(2.776 * Math.sqrt(2.5 / 5), 3);
  });

  it('computes batch means and autocorrelation', () => {
    expect(batchMeans([1, 3, 5, 7, 9, 11, 13], 3)).toEqual([2, 6, 10]);
    expect(lag1Autocorrelation([1, -1, 1, -1, 1, -1])).toBeLessThan(-0.7);
    const interval = batchMeansInterval([1, 3, 5, 7], 2, 0.9);
    expect(interval.means).toEqual([2, 6]);
    expect(interval.center).toBe(4);
  });

  it('shows that naive intervals undercover and batch means do not', () => {
    const result = coverageExperiment({
      lambda: 0.8,
      mu: 1,
      customers: 20000,
      warmup: 500,
      batches: 20,
      replications: 200,
      confidence: 0.95,
      seed: 5,
    });
    const naive = result.naive.filter((i) => covers(i, result.truth)).length / 200;
    const batch = result.batch.filter((i) => covers(i, result.truth)).length / 200;
    expect(naive).toBeLessThan(0.6);
    expect(batch).toBeGreaterThan(0.82);
  });
});
