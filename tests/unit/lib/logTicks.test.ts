import { describe, expect, it } from 'vitest';
import { formatLogTick, logTicks } from '../../../src/lib/format/ticks.ts';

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

  it('keeps a single round value between the ends of a narrow domain', () => {
    expect(logTicks(3, 8)).toEqual([3, 5, 8]);
    expect(logTicks(3, 4)).toEqual([3, 4]);
  });

  it('returns nothing for an invalid domain', () => {
    expect(logTicks(0, 10)).toEqual([]);
    expect(logTicks(10, 5)).toEqual([]);
  });
});

describe('formatLogTick', () => {
  it('writes round values without trailing zeros', () => {
    expect([0.0005, 0.002, 0.01, 0.1, 1, 20, 500].map(formatLogTick)).toEqual([
      '0.0005',
      '0.002',
      '0.01',
      '0.1',
      '1',
      '20',
      '500',
    ]);
  });

  it('uses a superscript exponent for very small and very large values', () => {
    expect(formatLogTick(5e-5)).toBe('5 \u00d7 10\u207b\u2075');
    expect(formatLogTick(1e-6)).toBe('10\u207b\u2076');
    expect(formatLogTick(2e7)).toBe('2 \u00d7 10\u2077');
  });

  it('keeps three significant digits for other values', () => {
    expect(formatLogTick(0.004321)).toBe('0.00432');
    expect(formatLogTick(3.7)).toBe('3.7');
  });
});
