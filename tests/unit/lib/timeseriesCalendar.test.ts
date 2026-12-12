import { describe, expect, it } from 'vitest';
import { adjustCalendar } from '../../../src/lib/timeseries/index.ts';

const SHAPE = [0.9, 0.92, 0.97, 1.0, 1.03, 1.08, 1.15, 1.12, 1.02, 0.98, 0.94, 0.9];
const YEARS = 8;

/** Multiplicative series with a level that grows 0.4 % a month, a known seasonal shape and an Easter factor. */
function synthetic(easterFactor: number, outlierAt: number | null, outlierFactor = 1) {
  const easter: number[] = [];
  const values = Array.from({ length: YEARS * 12 }, (_, t) => {
    const month = t % 12;
    // Easter alternates between March and April from one year to the next.
    const isEaster = month === (Math.floor(t / 12) % 2 === 0 ? 2 : 3) ? 1 : 0;
    easter.push(isEaster);
    const outlier = t === outlierAt ? outlierFactor : 1;
    return 100 * 1.004 ** t * (SHAPE[month] ?? 1) * easterFactor ** isEaster * outlier;
  });
  return { values, easter };
}

describe('adjustCalendar', () => {
  it('recovers the Easter factor of a noise-free series', () => {
    const { values, easter } = synthetic(1.08, null);
    const result = adjustCalendar(values, easter, null, true, false);
    expect(result.easterFactor).toBeCloseTo(1.08, 2);
  });

  it('recovers the outlier factor when it is modeled', () => {
    const { values, easter } = synthetic(1.08, 50, 1.25);
    const result = adjustCalendar(values, easter, 50, true, true);
    expect(result.outlierFactor).toBeCloseTo(1.25, 2);
    expect(result.easterFactor).toBeCloseTo(1.08, 2);
  });

  it('gives seasonal factors with geometric mean one', () => {
    const { values, easter } = synthetic(1.08, null);
    const result = adjustCalendar(values, easter, null, true, false);
    const logMean = result.factors.reduce((a, f) => a + Math.log(f), 0) / 12;
    expect(logMean).toBeCloseTo(0, 10);
  });

  it('leaves the March and April factors contaminated when Easter is ignored', () => {
    const { values, easter } = synthetic(1.08, null);
    const corrected = adjustCalendar(values, easter, null, true, false);
    const ignored = adjustCalendar(values, easter, null, false, false);
    expect((ignored.factors[2] ?? 0) / (corrected.factors[2] ?? 1)).toBeGreaterThan(1.02);
    expect(ignored.easterFactor).toBe(1);
  });

  it('removes the seasonal and Easter effects from the adjusted series', () => {
    const { values, easter } = synthetic(1.08, null);
    const result = adjustCalendar(values, easter, null, true, false);
    const ratios = result.adjusted.slice(13, 60).map((v, i) => v / (result.adjusted[12 + i] ?? 1));
    for (const r of ratios) expect(r).toBeCloseTo(1.004, 2);
  });
});
