import { describe, expect, it } from 'vitest';
import { sweepValues } from '../../../src/visualizations/archetypes/DistributionExplorer/familySweep.ts';

const grid = (step: number, min = 0, max = 1) => ({
  min,
  max,
  snap: (value: number) => Number((Math.round(value / step) * step).toFixed(6)),
});

describe('sweepValues', () => {
  it('keeps the current probability as one of the rows, in increasing order', () => {
    const rows = sweepValues('p', 0.7, grid(0.01));
    expect(rows).toContain(0.7);
    expect(rows).toEqual([...rows].sort((a, b) => a - b));
    expect(rows).toHaveLength(9);
  });

  it('replaces the nearest tenth with an off-grid current value', () => {
    const rows = sweepValues('p', 0.12, grid(0.01));
    expect(rows).toContain(0.12);
    expect(rows).not.toContain(0.1);
  });

  it('sweeps a rate as multiples of the current value within its bounds', () => {
    expect(sweepValues('lambda', 2.5, grid(0.1, 0.1, 25))).toEqual([
      0.6, 1.3, 1.9, 2.5, 3.8, 5, 7.5,
    ]);
  });

  it('drops repeated rows of an integer parameter', () => {
    const rows = sweepValues('K', 2, grid(1, 0, 20));
    expect(new Set(rows).size).toBe(rows.length);
    expect(rows).toContain(2);
  });
});
