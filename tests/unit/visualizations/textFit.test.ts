import { describe, expect, it } from 'vitest';
import { axisTicks } from '../../../src/visualizations/shared/axisTicks.ts';
import { estimateWidth, fitLines, wrapWords } from '../../../src/visualizations/shared/textFit.ts';

describe('text fitting for narrow charts', () => {
  it('keeps a label on one line at full size when it fits', () => {
    const { lines, size } = fitLines('Norte', 200, 12, 9, 2);
    expect(lines).toEqual(['Norte']);
    expect(size).toBe(12);
  });

  it('shrinks the font before wrapping', () => {
    const width = estimateWidth('Corporativos', 10);
    const { lines, size } = fitLines('Corporativos', width, 12, 9, 2);
    expect(lines).toEqual(['Corporativos']);
    expect(size).toBeLessThan(12);
    expect(estimateWidth('Corporativos', size)).toBeLessThanOrEqual(width);
  });

  it('wraps at word boundaries when shrinking is not enough', () => {
    const { lines, size } = fitLines('Menos de 5 años', 60, 12, 9, 2);
    expect(size).toBe(9);
    expect(lines.length).toBe(2);
    expect(lines.join(' ')).toBe('Menos de 5 años');
  });

  it('marks the cut when the text needs more lines than allowed', () => {
    const { lines } = fitLines('uno dos tres cuatro cinco seis', 20, 12, 9, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith('...')).toBe(true);
  });

  it('never splits a single word', () => {
    expect(wrapWords('Supercalifragilístico', 10, 12)).toEqual(['Supercalifragilístico']);
  });
});

describe('axis ticks', () => {
  it('uses fewer ticks on narrow axes and caps them on wide ones', () => {
    expect(axisTicks(300, 7)).toBe(3);
    expect(axisTicks(1000, 7)).toBe(7);
    expect(axisTicks(50, 7)).toBe(2);
  });
});
