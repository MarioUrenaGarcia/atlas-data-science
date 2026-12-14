import { describe, expect, it } from 'vitest';
import {
  benjaminiHochberg,
  benjaminiYekutieli,
  bonferroni,
  dunnettCritical,
  familywiseErrorIndependent,
  harmonic,
  hochberg,
  holm,
  qValues,
  rejected,
  scheffeCritical,
  sidak,
  storeyPi0,
  studentizedRangeCdf,
  studentizedRangeQuantile,
} from '../../../src/lib/inference/multiple.ts';

const p = [0.01, 0.04, 0.03, 0.005, 0.2];

describe('p-value adjustments', () => {
  it('Bonferroni and Sidak', () => {
    expect(bonferroni(p)).toEqual([0.05, 0.2, 0.15, 0.025, 1]);
    expect(sidak([0.01])[0]).toBeCloseTo(0.01, 12);
    expect(sidak(p)[3]).toBeCloseTo(1 - 0.995 ** 5, 12);
  });

  it('Holm is step-down with a running maximum', () => {
    const adjusted = holm(p);
    [0.04, 0.09, 0.09, 0.025, 0.2].forEach((v, i) => expect(adjusted[i]).toBeCloseTo(v, 12));
  });

  it('Hochberg is step-up with a running minimum', () => {
    const adjusted = hochberg(p);
    [0.04, 0.08, 0.08, 0.025, 0.2].forEach((v, i) => expect(adjusted[i]).toBeCloseTo(v, 12));
  });

  it('Benjamini-Hochberg and Benjamini-Yekutieli', () => {
    const bh = benjaminiHochberg(p);
    [0.025, 0.05, 0.05, 0.025, 0.2].forEach((v, i) => expect(bh[i]).toBeCloseTo(v, 12));
    const by = benjaminiYekutieli(p);
    bh.forEach((v, i) => expect(by[i]).toBeCloseTo(Math.min(1, v * harmonic(5)), 12));
    expect(harmonic(5)).toBeCloseTo(137 / 60, 12);
  });

  it('Storey q-values scale the BH adjustment by the estimated share of nulls', () => {
    const many = [0.001, 0.002, 0.01, 0.6, 0.7, 0.8, 0.9, 0.55];
    const pi0 = storeyPi0(many);
    // Five p-values above 0.5 out of eight give 5 / (8 x 0.5) = 1.25, capped at 1.
    expect(pi0).toBe(1);
    expect(storeyPi0([0.001, 0.002, 0.01, 0.02, 0.6, 0.8, 0.3, 0.4])).toBeCloseTo(0.5, 12);
    const q = qValues([0.001, 0.2, 0.7, 0.9]);
    expect(storeyPi0([0.001, 0.2, 0.7, 0.9])).toBeCloseTo(1, 12);
    benjaminiHochberg([0.001, 0.2, 0.7, 0.9]).forEach((v, i) => expect(q[i]).toBeCloseTo(v, 12));
  });

  it('rejection sets and the familywise error of independent tests', () => {
    expect(rejected(holm(p), 0.05)).toEqual([true, false, false, true, false]);
    expect(rejected(benjaminiHochberg(p), 0.05)).toEqual([true, true, true, true, false]);
    expect(familywiseErrorIndependent(20, 0.05)).toBeCloseTo(0.6415, 4);
  });
});

describe('simultaneous critical values', () => {
  it('studentized range matches the published table', () => {
    expect(studentizedRangeQuantile(0.05, 3, 10)).toBeCloseTo(3.877, 2);
    expect(studentizedRangeQuantile(0.05, 4, 20)).toBeCloseTo(3.958, 2);
    expect(studentizedRangeQuantile(0.05, 3, Number.POSITIVE_INFINITY)).toBeCloseTo(3.314, 2);
    expect(studentizedRangeCdf(3.877, 3, 10)).toBeCloseTo(0.95, 3);
  });

  it('with two means the studentized range is sqrt(2) times the absolute t', () => {
    expect(studentizedRangeQuantile(0.05, 2, Number.POSITIVE_INFINITY)).toBeCloseTo(
      1.959964 * Math.SQRT2,
      3,
    );
  });

  it('Dunnett and Scheffé critical values', () => {
    expect(dunnettCritical(0.05, 3, 20)).toBeCloseTo(2.54, 2);
    expect(dunnettCritical(0.05, 2, 10)).toBeCloseTo(2.57, 2);
    expect(dunnettCritical(0.05, 1, Number.POSITIVE_INFINITY)).toBeCloseTo(1.96, 2);
    expect(scheffeCritical(0.05, 2, 1e6)).toBeCloseTo(1.96, 2);
  });
});
