import { describe, expect, it } from 'vitest';
import {
  bcaInterval,
  bootstrapReplicates,
  bootstrapT,
  bootstrapTMean,
  jackknife,
  labelledDifference,
  movingBlockResample,
  percentileInterval,
  permutationPValue,
  resample,
  subsample,
} from '../../../src/lib/inference/resampling.ts';
import { Random } from '../../../src/lib/random/index.ts';
import { mean, standardDeviation, variance } from '../../../src/lib/stats/index.ts';

const data = [3.1, 4.7, 2.2, 5.9, 4.4, 3.8, 6.5, 2.9, 4.1, 5.2];

describe('bootstrap', () => {
  it('resamples are reproducible and use only observed values', () => {
    const a = resample(new Random(7), data);
    const b = resample(new Random(7), data);
    expect(a).toEqual(b);
    expect(a.every((v) => data.includes(v))).toBe(true);
  });

  it('the bootstrap standard error of the mean approaches s_n / sqrt(n)', () => {
    const reps = bootstrapReplicates(new Random(3), data, mean, 20000);
    const plugIn = Math.sqrt(variance(data, true) / data.length);
    expect(standardDeviation(reps)).toBeCloseTo(plugIn, 2);
    expect(mean(reps)).toBeCloseTo(mean(data), 1);
  });

  it('percentile interval brackets the estimate', () => {
    const reps = bootstrapReplicates(new Random(5), data, mean, 2000);
    const ci = percentileInterval(reps, 0.05);
    expect(ci.lower).toBeLessThan(mean(data));
    expect(ci.upper).toBeGreaterThan(mean(data));
  });

  it('BCa reduces to the percentile interval for a symmetric case', () => {
    const symmetric = [-3, -2, -1, 0, 1, 2, 3];
    const reps = bootstrapReplicates(new Random(11), symmetric, mean, 4000);
    const bca = bcaInterval(symmetric, mean, reps, 0.1);
    expect(bca.acceleration).toBeCloseTo(0, 12);
    expect(Math.abs(bca.z0)).toBeLessThan(0.06);
  });

  it('BCa acceleration is positive for right-skewed data and the mean', () => {
    const skewed = [0.1, 0.2, 0.2, 0.3, 0.5, 0.6, 0.9, 1.4, 2.8, 6.1];
    const reps = bootstrapReplicates(new Random(2), skewed, mean, 2000);
    expect(bcaInterval(skewed, mean, reps, 0.05).acceleration).toBeGreaterThan(0);
  });

  it('bootstrap-t interval contains the mean', () => {
    const r = bootstrapTMean(new Random(9), data, 2000, 0.05);
    expect(r.lower).toBeLessThan(mean(data));
    expect(r.upper).toBeGreaterThan(mean(data));
    expect(r.se).toBeCloseTo(standardDeviation(data) / Math.sqrt(data.length), 12);
  });
});

describe('jackknife', () => {
  it('for the mean the jackknife standard error is s / sqrt(n) and the bias is 0', () => {
    const j = jackknife(data, mean);
    expect(j.se).toBeCloseTo(standardDeviation(data) / Math.sqrt(data.length), 12);
    expect(j.bias).toBeCloseTo(0, 12);
  });

  it('corrects the bias of the plug-in variance exactly', () => {
    const plugIn = (x: readonly number[]) => variance(x, true);
    const j = jackknife(data, plugIn);
    expect(j.estimate - j.bias).toBeCloseTo(variance(data), 10);
  });
});

describe('blocks, subsamples and permutations', () => {
  it('moving blocks keep consecutive runs of the series', () => {
    const series = Array.from({ length: 20 }, (_, i) => i);
    const { values, starts } = movingBlockResample(new Random(4), series, 5);
    expect(values).toHaveLength(20);
    expect(starts).toHaveLength(4);
    starts.forEach((s, k) =>
      expect(values.slice(5 * k, 5 * k + 5)).toEqual([s, s + 1, s + 2, s + 3, s + 4]),
    );
  });

  it('subsamples have no repeated observations', () => {
    const s = subsample(new Random(1), data, 6);
    expect(new Set(s).size).toBe(6);
  });

  it('labelled differences and the permutation p-value', () => {
    expect(labelledDifference([1, 2, 10, 12], [false, false, true, true])).toBe(9.5);
    expect(permutationPValue(2, [0.5, -2.5, 1, 3])).toBeCloseTo(3 / 5, 12);
  });
});

describe('general bootstrap-t', () => {
  it('for the mean the jackknife standard error matches s / sqrt(n)', () => {
    const r = bootstrapT(new Random(9), data, mean, 500, 0.05);
    expect(r.se).toBeCloseTo(standardDeviation(data) / Math.sqrt(data.length), 12);
    expect(r.lower).toBeLessThan(mean(data));
    expect(r.upper).toBeGreaterThan(mean(data));
  });
});
