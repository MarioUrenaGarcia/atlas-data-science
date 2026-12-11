import { describe, expect, it } from 'vitest';
import { logTicks } from '../../../src/lib/format/ticks.ts';

describe('logTicks', () => {
  it('uses 1, 2 and 5 times each power of ten when they fit', () => {
    expect(logTicks(5, 200)).toEqual([5, 10, 20, 50, 100, 200]);
  });

  it('falls back to powers of ten when 1, 2 and 5 would crowd the axis', () => {
    expect(logTicks(5, 5000)).toEqual([10, 100, 1000]);
  });

  it('skips decades when even the powers of ten are too many', () => {
    expect(logTicks(1e-6, 1, 4)).toEqual([1e-6, 1e-4, 1e-2, 1]);
  });

  it('handles small values without floating point noise', () => {
    expect(logTicks(0.002, 0.3)).toEqual([0.01, 0.1]);
    expect(logTicks(0.02, 0.6)).toEqual([0.02, 0.05, 0.1, 0.2, 0.5]);
  });

  it('returns nothing for an invalid domain', () => {
    expect(logTicks(0, 10)).toEqual([]);
    expect(logTicks(10, 5)).toEqual([]);
  });
});
